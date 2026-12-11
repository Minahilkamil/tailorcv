import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const API_PORT = 8001;
const WEB_PORT = 5174;
const dbDir = mkdtempSync(join(tmpdir(), 'tailorcv-e2e-')); // a fresh database every run
const chromiumPath = process.env.PW_CHROMIUM_PATH; // only for unusual environments; normally unset

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: chromiumPath ? { executablePath: chromiumPath, args: ['--no-sandbox', '--disable-gpu'] } : {},
  },
  webServer: [
    {
      // Real backend, real database (SQLite file), no mocks.
      command: process.env.E2E_BACKEND_CMD ?? `python -m uvicorn app.main:app --port ${API_PORT}`,
      cwd: 'backend',
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: !process.env.CI,
      env: {
        SECRET_KEY: 'e2e-secret-key-that-is-long-enough-1234567890',
        DATABASE_URL: `sqlite:///${join(dbDir, 'e2e.db').replace(/\\/g, '/')}`,
        CORS_ORIGINS: `http://localhost:${WEB_PORT}`,
        GEMINI_API_KEY: '',
        GEMINI_MODEL: '',
      },
    },
    {
      command: `npm run dev -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: { VITE_API_URL: `http://localhost:${API_PORT}` },
    },
  ],
});
