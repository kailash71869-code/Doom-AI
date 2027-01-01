// @ts-check
import { defineConfig, devices } from '@playwright/test';

const API_PORT = process.env.E2E_API_PORT || '3100';
const WEB_PORT = process.env.E2E_WEB_PORT || '5174';
const API_URL = process.env.E2E_API_URL || `http://127.0.0.1:${API_PORT}`;
const BASE_URL = process.env.E2E_BASE_URL || `http://127.0.0.1:${WEB_PORT}`;
const REUSE_SERVERS = process.env.REUSE_SERVERS === 'true';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm --prefix server start',
      env: { PORT: API_PORT },
      url: API_URL,
      reuseExistingServer: REUSE_SERVERS,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `npm --prefix client run dev -- --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      env: { VITE_BASE_URL: API_URL },
      url: BASE_URL,
      reuseExistingServer: REUSE_SERVERS,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
