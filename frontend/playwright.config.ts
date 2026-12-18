import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    trace: 'off',
    serviceWorkers: 'block',
  },
  webServer: {
    command:
      (process.env['QUEST_PREBUILT'] ? '' : 'npm run build && ') +
      'http-server dist/quest/browser -a localhost -p 4173 -c-1 -P http://localhost:4173?',
    url: 'http://localhost:4173',
    timeout: 120000,
  },
});
