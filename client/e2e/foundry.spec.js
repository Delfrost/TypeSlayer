import { expect, test } from '@playwright/test';
import { roadAt } from '../src/game/roads.js';

test('the Foundry plays from the opening shot through three Sentinel phases and the ending', async ({ page }) => {
  test.setTimeout(108000);
  const errors = [];
  const badAssets = [];
  const saves = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (/Texture .*has no frame/i.test(message.text())) errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400 && /\/assets\/(actor-animations|campaign|foundry|fx)\//.test(response.url())) badAssets.push(response.url());
  });
  page.on('request', request => {
    if (request.url().endsWith('/api/games/session')) saves.push(request.url());
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Play the Foundry' }).press('Enter');
  const scene = page.locator('.foundry-cinematic');
  const assertShot = async (caption, asset, action) => {
    await expect(scene.getByRole('heading', { name: caption })).toBeVisible();
    const image = scene.locator('img');
    await expect(image).toHaveAttribute('src', `/assets/foundry/${asset}.webp`);
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('#game-container')).toBeHidden();
    await expect(scene.getByRole('button', { name: action })).toBeFocused();
    await page.keyboard.press('Enter');
  };

  await assertShot('The second bell', 'arrival', 'Enter the foundry');
  const normal = page.getByRole('textbox', { name: 'Type an enemy or ally word' });
  await expect(normal).toBeFocused();
  const word = page.locator('.minion-word-row:not(.row-ally) .minion-word-text').first();
  const combo = page.locator('.foundry-combo-title [role="status"]');
  const comboMilestones = new Map([[3, 'Frostblade'], [6, 'Stormbow'], [9, 'Tempest Break']]);
  let count = 0;
  let linkedPack = false;
  while (count < roadAt(6).kills) {
    await expect(word).toBeAttached({ timeout: 12000 });
    const name = await word.textContent();
    const matches = page.locator(`.minion-word-row:not(.row-ally)[data-word="${name}"]`);
    const linkSize = await matches.count();
    if (linkSize > 1) linkedPack = true;
    const previous = count;
    count += linkSize;
    await normal.pressSequentially(name, { delay: 18 });
    await expect(matches).toHaveCount(0);
    const crossed = [...comboMilestones].find(([threshold]) => previous < threshold && count >= threshold);
    const move = crossed?.[1];
    if (previous >= 9) continue;
    await expect(combo).toHaveText(move ? `${count} · ${move}` : String(count));
  }
  expect(linkedPack).toBe(true);
  await assertShot('Frostforged Sentinel', 'reveal', 'Face the Sentinel');

  const boss = page.getByRole('textbox', { name: 'Type the boss sentence' });
  const remaining = page.locator('.boss-char-remaining');
  const phase = page.locator('.foundry-boss-phase');
  const strike = async attack => {
    await expect(phase).toContainText(attack);
    await expect(boss).toBeFocused();
    await page.keyboard.type(await remaining.textContent(), { delay: 25 });
  };
  await strike('Rime Hammer');
  await assertShot('A name in the iron', 'fracture', 'Break the ward');
  await expect(phase).toContainText('Stormcall');
  await expect(phase).toContainText('Stormcall incoming', { timeout: 22000 });
  await expect(page.locator('.box-retreating')).toBeVisible();
  await strike('Stormcall');
  await strike('White Tempest');
  await assertShot('The last toll', 'dawn', 'Finish chapter');

  await expect(page.getByRole('heading', { name: 'The foundry is free' })).toBeVisible();
  await expect(page.locator('.run-result dd').last()).toHaveText('1');
  expect(errors).toEqual([]);
  expect(badAssets).toEqual([]);
  expect(saves).toEqual([]);
});

test('the Foundry supports reduced motion, skipping, and replay on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play the Foundry' }).click();
  const cinema = page.locator('.foundry-cinematic');
  await expect(cinema.locator('img')).toHaveCSS('animation-name', 'none');
  await cinema.getByRole('button', { name: 'Skip cinematics' }).click();
  await expect(cinema).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Type an enemy or ally word' })).toBeFocused();
  expect(await page.locator('.battle-view').evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'New run' }).click();
  await expect(cinema.getByRole('heading', { name: 'The second bell' })).toBeVisible();
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play the Foundry' })).toBeVisible();
});
