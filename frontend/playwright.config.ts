import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  // Bound concurrent Chromium profiles while software 3D and IndexedDB share the machine.
  workers: process.env['CI'] ? undefined : 3,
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
      (process.env['QUEST_PREBUILT'] ? '' : 'npm run build && ') + 'node tools/verify/serve.mjs',
    url: 'http://localhost:4173',
    timeout: 120000,
  },
});
