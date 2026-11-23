const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateResult, countMistakes, makePrompts } = require('../services/rankedTrials');
const { validateGameSession } = require('../middleware/validation');

test('trial results come from server progress, timing, and mistakes', () => {
  const prompts = makePrompts();
  const startedAt = new Date(0);
  const finishedAt = new Date(60000);
  const result = calculateResult({ trialId: 'test', user: 'account', prompts, step: 2, mistakes: 5, startedAt, finishedAt });
  const chars = prompts[0].length + prompts[1].length;
  assert.equal(result.submissionId, 'trial-test');
  assert.equal(result.levelReached, 2);
  assert.equal(result.score, chars * 3 + 190);
  assert.equal(result.wpm, Math.round(chars / 5));
  assert.equal(result.verification, 'server-trial');
  assert.equal(calculateResult({ prompts, step: 0 }), null);
});

test('the trial accepts letter case and checks spaces and punctuation', () => {
  assert.equal(countMistakes('Guard the road.', 'guard the road.'), 0);
  assert.equal(countMistakes('Guard the road.', 'guard the road?'), 1);
  assert.equal(countMistakes('Guard the road.', 'guard  the road.'), 10);
});

test('ordinary submissions cannot label themselves as verified trials', () => {
  const body = { submissionId: '966748a3-8011-4dc6-8de8-622961fd1577', score: 100, levelReached: 1, wpm: 42, accuracy: 90, wordsTyped: 10, durationSeconds: 60 };
  for (const patch of [{ wpmVersion: 3 }, { verification: 'server-trial' }, { gameMode: 'ranked_trial' }]) {
    const res = { status: code => { assert.equal(code, 400); return res; }, json: () => {} };
    validateGameSession({ body: { ...body, ...patch } }, res, () => assert.fail('Unverified payload accepted'));
  }
});
