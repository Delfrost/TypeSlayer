const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateGameSession, validateRegistration } = require('../middleware/validation');
const valid = { submissionId: '966748a3-8011-4dc6-8de8-622961fd1577', score: 100, levelReached: 1, wpm: 42, accuracy: 90, wordsTyped: 10, durationSeconds: 60 };
function validate(fn, body) { let status; let passed = false; const req = { body }; fn(req, { status(code) { status = code; return this; }, json() {} }, () => { passed = true; }); return { status, passed, body: req.body }; }
test('accepts bounded result and applies defaults', () => { const r = validate(validateGameSession, valid); assert.equal(r.passed, true); assert.equal(r.body.gameMode, 'normal'); });
test('rejects extreme results and unknown ownership fields', () => { for (const patch of [{ wpm: 99999 }, { score: -1 }, { user: 'someone' }, { submissionId: 'bad' }, { levelReached: 6 }]) assert.equal(validate(validateGameSession, { ...valid, ...patch }).status, 400); });
test('normalizes email and rejects short passwords', () => { const body = { username: 'Slayer', email: 'HERO@example.com', password: 'longpassword123' }; assert.equal(validate(validateRegistration, body).body.email, 'hero@example.com'); assert.equal(validate(validateRegistration, { ...body, password: '123456' }).status, 400); });
