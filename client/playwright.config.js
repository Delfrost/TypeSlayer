import process from 'node:process';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.TEST_PORT || 47402);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 65000,
  use: {
    baseURL,
    viewport: { width: 1024, height: 768 },
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    }
  },
  webServer: {
    command: 'node server.js',
    cwd: '../server',
    url: baseURL + '/api/health',
    env: {
      NODE_ENV: 'production',
      MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/typeslayer_ci',
      JWT_SECRET: 'isolated-production-smoke-test-secret-only',
      CLIENT_URL: baseURL,
      PORT: String(port)
    }
  }
});
