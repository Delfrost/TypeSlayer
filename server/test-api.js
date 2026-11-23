const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const axios = require('axios');

const api = axios.create({ baseURL: process.env.API_URL || 'http://localhost:5000/api', timeout: 10000 });

async function smoke() {
  const { data: health } = await api.get('/health');
  assert.equal(health.status, 'OK');

  const suffix = Date.now();
  const credentials = { email: `smoke-${suffix}@example.com`, password: 'isolated-test-password' };
  const registration = await api.post('/auth/register', { ...credentials, username: `Smoke${suffix}` });
  const sessionCookie = registration.headers['set-cookie'][0].split(';')[0];
  api.defaults.headers.common.Cookie = sessionCookie;

  const result = {
    submissionId: randomUUID(), score: 1500, levelReached: 3, wpm: 65, wpmVersion: 2,
    accuracy: 93, wordsTyped: 120, durationSeconds: 180
  };
  const save = await api.post('/games/session', result);
  assert.equal(save.status, 201);
  assert.equal((await api.post('/games/session', result)).status, 200);

  const { data: history } = await api.get('/games/history');
  assert.equal(history.games.length, 1);
  assert.equal(history.games[0].wpmVersion, 2);
  const { data: stats } = await api.get('/games/stats');
  assert.equal(stats.overallStats.bestWPM, 65);

  const loggedIn = await api.post('/auth/login', credentials);
  assert.equal(loggedIn.status, 200);
  api.defaults.headers.common.Cookie = loggedIn.headers['set-cookie'][0].split(';')[0];
  await api.delete('/auth/account', { data: { password: credentials.password } });
  await assert.rejects(api.get('/auth/profile'), error => error.response?.status === 401);
  console.log('Health, account, save idempotency, history, stats, and deletion checks passed.');
}

smoke().catch(error => {
  console.error('API smoke failed', error.response?.status || error.message);
  process.exitCode = 1;
});
