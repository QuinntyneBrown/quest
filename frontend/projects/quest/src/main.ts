import { isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).then(
  async () => {
    if (isDevMode() || !('serviceWorker' in navigator)) return;
    try {
      await navigator.serviceWorker.register('/ngsw-worker.js');
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({ action: 'INITIALIZE' });
    } catch {
      // Installation is optional. A blocked worker must never prevent an online ride.
    }
  },
  (err) => console.error(err),
);
