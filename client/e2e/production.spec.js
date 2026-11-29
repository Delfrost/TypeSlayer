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
  const target = page.locator('.minion-word-text').first();
  await expect(target).toBeVisible({ timeout: 15000 });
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
    data: { submissionId: randomUUID(), score: 9000000, levelReached: 5, wpm: 399, wpmVersion: 2, accuracy: 100, wordsTyped: 50, durationSeconds: 40 }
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

test('the full campaign tells the story through all five roads and the ending', async ({ page }) => {
  test.setTimeout(280000);
  const errors = [];
  const rejectedAssets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => {
    if (request.url().includes('/assets/') && request.failure().errorText !== 'net::ERR_ABORTED') {
      rejectedAssets.push(request.url());
    }
  });
  const voiceRequests = [];
  page.on('request', request => {
    if (request.url().includes('/assets/voice/')) voiceRequests.push(request.url());
  });
  await page.addInitScript(() => {
    window.campaignHud = {};
    let random = 1715;
    Math.random = () => {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      return random / 4294967296;
    };
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
      const match = String(value).match(/^(Road|Lives|Score): (\d+)$/);
      if (match) window.campaignHud[match[1]] = Number(match[2]);
      return fillText.call(this, value, ...args);
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Enter the forest/ }).press('Enter');
  await expect(page.locator('.campaign-story')).toContainText('the village bell went silent');
  const normal = page.getByRole('textbox', { name: 'Type an enemy or ally word' });
  const boss = page.getByRole('textbox', { name: 'Type the boss sentence' });
  const result = page.locator('.run-result');
  const endsAt = Date.now() + 260000;
  let bossHits = 0;
  let finalCounterattack = false;
  const bossesInStory = new Set();
  let road;

  while (Date.now() < endsAt && !await result.isVisible()) {
    expect(errors).toEqual([]);
    const { word, line, retreating, hud, story } = await page.evaluate(() => ({
      word: document.querySelector('.minion-word-text')?.textContent,
      line: document.querySelector('.boss-char-remaining')?.textContent,
      retreating: Boolean(document.querySelector('.box-retreating')),
      hud: window.campaignHud,
      story: document.querySelector('.campaign-story')?.textContent
    }));
    if (hud.Road !== road) {
      road = hud.Road;
      console.log('Campaign reached road', road);
    }
    if (line && !retreating) {
      expect(line.endsWith('.')).toBe(false);
      if (story) bossesInStory.add(story);
      if (road === 5 && !finalCounterattack) {
        await expect(page.locator('.box-retreating')).toBeVisible({ timeout: 26000 });
        finalCounterattack = true;
        continue;
      }
      await boss.focus();
      await page.keyboard.type(line, { delay: 42 });
      bossHits++;
    } else if (word && await normal.isVisible()) {
      await normal.press('Escape');
      await normal.pressSequentially(word, { delay: 42 });
    } else {
      await page.waitForTimeout(125);
    }
  }

  const hud = await page.evaluate(() => window.campaignHud);
  await expect(page.getByRole('heading', { name: 'Delfrost saved' }), JSON.stringify({ hud, bossHits, errors })).toBeVisible();
  expect(bossHits).toBe(18);
  expect(finalCounterattack).toBe(true);
  expect(bossesInStory.size).toBe(5);
  await expect(result).toContainText('The bell rings once for every name in the ledger.');
  expect(voiceRequests).toEqual([]);
  expect(errors).toEqual([]);
  expect(rejectedAssets).toEqual([]);
  await page.getByRole('button', { name: 'Continue to the Foundry' }).click();
  await expect(page.getByRole('heading', { name: 'The second bell' })).toBeVisible();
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
