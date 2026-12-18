import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('account links open in an existing tab and a fresh tab', async ({ page, context }) => {
  await page.goto('/');
  const credits = page.getByRole('link', { name: 'Asset credits' });
  await expect(credits).toBeVisible();
  expect((await page.request.get(await credits.getAttribute('href'))).ok()).toBe(true);

  const verify = 'b'.repeat(64);
  await page.goto('/#verify=' + verify);
  await expect(page.getByRole('dialog', { name: 'Verify your email' })).toBeVisible();
  await expect(page).not.toHaveURL(/#verify=/);
  const verificationRequest = page.waitForRequest(request => request.url().endsWith('/api/auth/email/verify'));
  await page.getByRole('button', { name: 'Confirm email address' }).click();
  expect((await verificationRequest).postDataJSON()).toEqual({ token: verify });

  const reset = 'a'.repeat(64);
  const tab = await context.newPage();
  await tab.goto('/#reset=' + reset);
  await expect(tab.getByRole('dialog', { name: 'Choose a new password' })).toBeVisible();
  await expect(tab).not.toHaveURL(/#reset=/);
  await tab.getByLabel('New password', { exact: true }).fill('isolated-test-password');
  const resetRequest = tab.waitForRequest(request => request.url().endsWith('/api/auth/recovery/reset'));
  await tab.getByRole('button', { name: 'Set password' }).click();
  expect((await resetRequest).postDataJSON()).toEqual({ token: reset, password: 'isolated-test-password' });
});

test('production browser starts the campaign with a keyboard and displays a fitted field', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (let index = 0; index < 101; index++) {
    expect((await page.request.get('/favicon.svg')).ok()).toBe(true);
  }
  expect((await page.request.get('/api/health')).ok()).toBe(true);
  await page.goto('/');
  await page.getByRole('button', { name: 'Quick tutorial' }).press('Enter');
  const lesson = page.getByRole('textbox', { name: 'Type the text above' });
  await lesson.pressSequentially('thorn');
  await lesson.pressSequentially('shield');
  await lesson.pressSequentially('Guard the road');
  await expect(page.getByRole('heading', { name: 'Tutorial complete' })).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).press('Enter');

  await page.getByRole('button', { name: /Enter the forest/ }).press('Enter');
  await page.getByRole('button', { name: 'Skip cinematics' }).press('Enter');
  const target = page.locator('.minion-word-text').first();
  await expect(target).toBeAttached({ timeout: 15000 });
  const field = await page.locator('.game-canvas-panel').boundingBox();
  const console = await page.locator('.typing-console-panel').boundingBox();
  expect(Math.abs(field.y - console.y)).toBeLessThan(3);
  expect(field.x + field.width).toBeLessThan(console.x);
  const input = page.getByRole('textbox', { name: 'Type an enemy or ally word' });
  await input.pressSequentially(await target.textContent(), { delay: 35 });
  await expect(input).toHaveValue('');

  await page.setViewportSize({ width: 390, height: 768 });
  const overflow = await page.locator('.game-canvas-panel').evaluate(panel => panel.scrollWidth - panel.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('save retry survives a reload and an expired session', async ({ page }) => {
  const suffix = String(Date.now());
  const account = { username: 'Road' + suffix, email: `road-${suffix}@example.technology`, password: 'isolated-test-password' };
  const registration = await page.request.post('/api/auth/register', { data: account });
  expect(registration.status()).toBe(201);
  expect((await registration.json()).token).toBeUndefined();
  expect(registration.headers()['set-cookie']).toMatch(/\bSameSite=Lax\b/i);
  expect((await page.context().cookies()).find(cookie => cookie.name === 'typeslayer_session')).toMatchObject({
    httpOnly: true, secure: true
  });

  await page.goto('/');
  await expect(page.getByRole('button', { name: account.username })).toBeVisible();
  await page.getByRole('button', { name: /Enter the forest/ }).press('Enter');
  await page.getByRole('button', { name: 'Skip cinematics' }).press('Enter');
  await page.context().clearCookies();
  await expect(page.getByRole('dialog', { name: 'Sign in' })).toBeVisible({ timeout: 45000 });
  await page.reload();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('button', { name: account.username })).toBeVisible();
  const queued = await page.evaluate(() => JSON.parse(localStorage.getItem(
    Object.keys(localStorage).find(key => key.startsWith('typeslayer.pending.'))
  )));
  const wrongAccount = { 'X-Run-Owner': '000000000000000000000000' };
  const rejected = await page.request.post('/api/games/session', { headers: wrongAccount, data: queued.result });
  expect(rejected.status()).toBe(409);
  expect((await rejected.json()).code).toBe('ACCOUNT_CHANGED');
  expect((await page.request.get('/api/games/history', { headers: wrongAccount })).status()).toBe(409);

  await page.route('**/api/games/session', route => route.abort());
  await page.getByRole('button', { name: 'Retry save' }).click();
  await expect(page.getByText('The result is queued. Retry when your connection returns.')).toBeVisible();
  await page.unroute('**/api/games/session');
  await page.getByRole('button', { name: 'Retry save' }).click();

  await expect.poll(async () => {
    const history = await page.request.get('/api/games/history');
    return (await history.json()).games?.map(game => game.wpmVersion);
  }).toEqual([2]);
  await expect(page.getByRole('button', { name: 'Retry save' })).toHaveCount(0);
  const replay = await page.request.post('/api/games/session', { headers: { 'X-Run-Owner': queued.owner }, data: queued.result });
  expect(replay.ok()).toBe(true);
  expect((await (await page.request.get('/api/games/history')).json()).games).toHaveLength(1);
});

test('only server-timed trial results enter the rankings', async ({ page }) => {
  const suffix = String(Date.now());
  const username = 'Rank' + suffix;
  const account = await page.request.post('/api/auth/register', {
    data: { username, email: `rank-${suffix}@example.com`, password: 'isolated-test-password' }
  });
  expect(account.status()).toBe(201);

  await page.goto('/');
  await expect(page.getByRole('button', { name: username })).toBeVisible();
  await page.getByRole('button', { name: 'Hall of champions' }).click();
  await page.getByRole('button', { name: 'Enter a ranked trial' }).click();
  await page.getByRole('button', { name: 'Start trial' }).click();
  const prompt = page.locator('.ranked-trial .training-prompt');
  const input = page.getByRole('textbox', { name: 'Type the sentence, then press Enter' });
  await expect(prompt).toBeVisible();
  await input.pressSequentially(await prompt.textContent(), { delay: 45 });
  await input.press('Enter');
  await expect(page.getByText(/Road 2 of 5/)).toBeVisible();
  await page.getByRole('button', { name: 'Finish trial' }).click();
  await expect(page.getByText(/Trial recorded/)).toBeVisible();
  await page.getByRole('button', { name: 'View rankings' }).click();
  await expect(page.locator('.leaderboard-entry').filter({ hasText: username })).toBeVisible();

  const history = await page.request.get('/api/games/history');
  const { games } = await history.json();
  expect(games).toHaveLength(1);
  expect(games[0]).toMatchObject({ gameMode: 'ranked_trial', wpmVersion: 3, level: 1 });
  const ordinary = await page.request.post('/api/games/session', {
    data: { submissionId: randomUUID(), score: 9000000, levelReached: 6, wpm: 399, wpmVersion: 2, accuracy: 100, wordsTyped: 50, durationSeconds: 40,
      gameStats: { bossesDefeated: 6, relicsCollected: 6 } }
  });
  expect(ordinary.status()).toBe(201);
  const response = await page.request.get('/api/leaderboard/top-scores');
  const { leaderboard } = await response.json();
  expect(leaderboard.find(row => row.username === username)).toMatchObject({ score: games[0].score, level: 1 });

  await page.getByRole('button', { name: 'Close dialog' }).press('Enter');
  await page.getByRole('button', { name: 'Your data' }).click();
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByLabel('Current password').fill('isolated-test-password');
  await page.getByRole('button', { name: 'Permanently delete account' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  const boardAfterDeletion = await page.request.get('/api/leaderboard/top-scores');
  expect((await boardAfterDeletion.json()).leaderboard.some(row => row.username === username)).toBe(false);
});

test('the campaign plays all six story chapters, their bosses, and their relics in one run', async ({ page }) => {
  test.setTimeout(310000);
  const errors = [];
  const badAssets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().includes('/assets/')) badAssets.push(response.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Enter the forest/ }).press('Enter');
  const scene = page.locator('.foundry-cinematic');
  const normal = page.getByRole('textbox', { name: 'Type an enemy or ally word' });
  const boss = page.getByRole('textbox', { name: 'Type the boss sentence' });
  const result = page.locator('.run-result');
  const arrivals = new Set();
  const endings = new Set();
  const lateRoadPhrases = new Set();
  const bosses = new Set();
  const relics = new Set();
  let strikes = 0;

  while (!await result.isVisible()) {
    expect(errors).toEqual([]);
    if (await scene.isVisible()) {
      const id = await scene.getAttribute('data-shot');
      const title = await scene.getByRole('heading').textContent();
      const image = scene.locator('img').first();
      await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      if (id === 'arrival') arrivals.add(title);
      if (id === 'dawn') endings.add(title);
      if (id === 'reveal') {
        bosses.add(title);
        const portrait = scene.locator('.shot-portrait');
        if (await portrait.count()) await expect.poll(() => portrait.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      }
      await scene.getByRole('button').first().press('Enter');
      await expect(scene.getByRole('heading', { name: title, exact: true })).toBeHidden();
      continue;
    }
    const { word, relic, line } = await page.evaluate(() => {
      const drop = document.querySelector('[data-relic]');
      const enemy = document.querySelector('.minion-word-row:not(.row-ally)');
      const pending = document.querySelector('.boss-char-remaining');
      return {
        word: (drop || enemy)?.dataset.word,
        relic: drop?.dataset.relic,
        line: pending?.textContent
      };
    });
    if (line && await boss.isVisible()) {
      await boss.focus();
      await page.keyboard.type(line, { delay: 10 });
      strikes++;
    } else if (word && await normal.isVisible()) {
      if (!relic && arrivals.size >= 5) {
        expect(word).toMatch(/^[a-z]+(?: [a-z]+){1,2}$/);
        lateRoadPhrases.add(arrivals.size);
      }
      await normal.press('Escape');
      await normal.pressSequentially(word, { delay: 20 });
      if (relic) relics.add(relic);
    } else {
      await page.waitForTimeout(125);
    }
  }

  await expect(result.getByRole('heading', { name: 'Delfrost saved' })).toBeVisible();
  await expect(result).toContainText('6 / 6');
  await expect(result.locator('dt', { hasText: 'Relics collected' }).locator('xpath=following-sibling::dd')).toHaveText('6');
  expect(arrivals.size).toBe(6);
  expect(endings.size).toBe(6);
  expect([...lateRoadPhrases]).toEqual([5, 6]);
  expect(bosses.size).toBe(6);
  expect(relics.size).toBe(6);
  expect(strikes).toBe(21);
  expect(errors).toEqual([]);
  expect(badAssets).toEqual([]);
});

test('the chapter menu opens each road and the Crossing plays independently', async ({ page }) => {
  test.setTimeout(115000);
  await page.goto('/');
  const titles = [
    'The Forest Road', 'The Iron Gate', 'The Ashen Court', 'The Bell Tower',
    'The Frostbound Foundry', 'The Drowned Crossing'
  ];
  const menu = page.getByRole('dialog', { name: 'Story chapters' });
  for (const title of titles) {
    await page.getByRole('button', { name: 'Choose a chapter' }).click();
    await menu.getByRole('button', { name: title, exact: false }).click();
    await expect(page.getByRole('heading', { name: title, exact: true }).first()).toBeVisible();
    if (title === 'The Drowned Crossing') break;
    await page.getByRole('button', { name: 'Home', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Enter chapter' }).press('Enter');
  const archer = page.locator('[data-attack="bow"]').first();
  await expect(archer).toContainText('Reed Archer', { timeout: 18000 });
  const health = page.getByRole('progressbar', { name: 'Current life health' });
  await expect(health).toHaveAttribute('value', '6');
  await expect(health).toHaveAttribute('value', '4', { timeout: 23000 });
  await expect(archer).toBeAttached();
  await expect(page.locator('.road-vitals')).toContainText('3 lives');

  await page.getByRole('button', { name: 'New run' }).click();
  await page.getByRole('button', { name: 'Enter chapter' }).press('Enter');
  const reveal = page.getByRole('button', { name: 'Face the boss' });
  const normal = page.getByRole('textbox', { name: 'Type an enemy or ally word' });
  const combo = page.locator('.foundry-combo-title [role="status"]');
  const moves = new Set();
  while (!await reveal.isVisible()) {
    const relic = page.locator('[data-relic]');
    const target = await relic.count() ? relic : page.locator('.minion-word-row:not(.row-ally)').first();
    if (!await target.count()) {
      await page.waitForTimeout(100);
      continue;
    }
    await normal.pressSequentially(await target.getAttribute('data-word'), { delay: 16 });
    const move = (await combo.textContent()).split(' · ')[1];
    if (move) moves.add(move);
  }
  expect([...moves]).toEqual(['Frostblade', 'Cinder Axe', 'Bellstrike']);
  await reveal.press('Enter');
  const vitals = page.locator('.road-vitals');
  await expect(vitals).toContainText('Relics 1');
  await expect(vitals).toContainText('Ward active');
  await expect(vitals).not.toContainText('Ward active', { timeout: 25000 });
  await expect(vitals).toContainText('2 lives', { timeout: 25000 });
  await expect(health).toHaveAttribute('value', '6');
  await expect(page.locator('.box-retreating')).toBeVisible();

  const boss = page.getByRole('textbox', { name: 'Type the boss sentence' });
  const prompt = page.locator('.boss-char-remaining');
  for (let ward = 3; ward > 0; ward--) {
    await expect(prompt).not.toBeEmpty();
    await boss.focus();
    await page.keyboard.type(await prompt.textContent(), { delay: 24 });
  }
  await page.getByRole('button', { name: 'Finish chapter' }).press('Enter');
  await expect(page.locator('.run-result')).toContainText('The Drowned Ferryman has fallen');
});

test('untimed boss practice and the audio controls work', async ({ page }) => {
  await page.addInitScript(() => {
    window.previewNotes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.previewNotes++;
      return start.apply(this, args);
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Audio and effects' }).click();
  await page.getByRole('button', { name: 'Preview audio' }).click();
  await expect.poll(() => page.evaluate(() => window.previewNotes)).toBeGreaterThan(0);
  await page.getByRole('checkbox', { name: 'Reduce combat effects' }).check();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('typeslayer.audio')).reducedEffects)).toBe(true);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Practice a boss' }).press('Enter');
  await page.getByRole('button', { name: 'Road 5', exact: true }).press('Enter');
  const prompt = page.locator('.boss-char-remaining');
  await expect(prompt).not.toBeEmpty({ timeout: 15000 });
  const text = await prompt.textContent();
  expect(text.endsWith('.')).toBe(false);
  await page.waitForTimeout(24000);
  await expect(prompt).toHaveText(text);
  await expect(page.getByRole('heading', { name: 'Quest ended' })).toHaveCount(0);
});

test('the Ashen Court soundtrack plays and minions enter one at a time with fresh prompts', async ({ page }) => {
  await page.addInitScript(() => {
    const pitches = [];
    const setPitch = AudioParam.prototype.setValueAtTime;
    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const oscillator = createOscillator.call(this);
      oscillator.frequency.setValueAtTime = function (frequency, time) {
        pitches.push(frequency);
        return setPitch.call(this, frequency, time);
      };
      return oscillator;
    };
    window.testCinematicPitches = pitches;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Choose a chapter' }).click();
  await page.getByRole('dialog', { name: 'Story chapters' }).getByRole('button', { name: /The Ashen Court/ }).click();
  const enter = page.getByRole('button', { name: 'Enter chapter' });
  await expect(enter).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.testCinematicPitches.length)).toBeGreaterThanOrEqual(8);
  const rows = page.locator('.minion-word-row:not(.row-ally)');
  await expect(rows).toHaveCount(0);
  await enter.click();
  await expect(rows.first()).toBeAttached({ timeout: 10000 });
  await expect(rows).toHaveCount(1);
  const firstWord = await rows.first().getAttribute('data-word');
  await expect(rows).toHaveCount(4, { timeout: 14000 });
  const wave = await rows.evaluateAll(items => items.map(item => item.dataset.word));
  expect(new Set(wave).size).toBe(4);
  expect(wave.every(word => /^[a-z]+$/.test(word))).toBe(true);
  await page.getByRole('button', { name: 'New run' }).click();
  await enter.click();
  await expect(rows.first()).toBeAttached({ timeout: 10000 });
  expect(await rows.first().getAttribute('data-word')).not.toBe(firstWord);
});

test('late bosses use a different prompt for every ward', async ({ page }) => {
  test.setTimeout(140000);
  await page.goto('/');
  for (const [level, wards] of [[4, 5], [5, 6], [6, 3]]) {
    await page.getByRole('button', { name: 'Practice a boss' }).click();
    await page.getByRole('button', { name: 'Road ' + level, exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Type the boss sentence' });
    const remaining = page.locator('.boss-char-remaining');
    const prompts = new Set();
    for (let ward = 0; ward < wards; ward++) {
      await expect(remaining).not.toBeEmpty();
      const line = await remaining.textContent();
      expect(prompts.has(line)).toBe(false);
      prompts.add(line);
      await input.focus();
      await page.keyboard.type(line, { delay: 8 });
      if (ward < wards - 1) await expect(remaining).not.toHaveText(line);
    }
    await expect(page.getByRole('heading', { name: 'Practice complete' })).toBeVisible();
    await page.getByRole('button', { name: 'Home', exact: true }).click();
  }
});
