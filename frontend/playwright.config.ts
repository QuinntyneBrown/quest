import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  // The performance spec measures frame times for minutes at a time: it runs only when a
  // person asks, with QUEST_PERF=1 (AGENTS.md, Low-power rendering).
  testIgnore: [
    ...(!process.env['QUEST_PERF'] ? ['**/perf/**'] : []),
    ...(!process.env['QUEST_SWEEPS'] ? ['**/sweeps/**'] : []),
  ],
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    // Specs run without 3D drawing, so a ride of an hour passes in seconds on the page's
    // clock: the ride falls back to the scenery's picture. `scene.spec.ts` turns 3D back on.
    launchOptions: { args: ['--disable-3d-apis'] },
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
