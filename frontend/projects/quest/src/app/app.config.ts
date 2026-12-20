import {
  ApplicationConfig,
  provideZonelessChangeDetection,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withRouterConfig,
  withComponentInputBinding,
  withViewTransitions,
} from '@angular/router';
import { BLUETOOTH_SUPPORT, CLOCK, RIDER_STORE } from '@quest/api';
import { NavigatorBluetoothSupport } from '@quest/domain/bluetooth/support';
import { SystemClock } from '@quest/domain/clock';
import { IndexedDbRiderStore } from '@quest/domain/riders';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
      withComponentInputBinding(),
      // A cross-fade between pages; skipped outright when the rider asks for reduced motion.
      withViewTransitions({
        onViewTransitionCreated: ({ transition }) => {
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) transition.skipTransition();
        },
      }),
    ),
    { provide: BLUETOOTH_SUPPORT, useClass: NavigatorBluetoothSupport },
    { provide: CLOCK, useClass: SystemClock },
    { provide: RIDER_STORE, useClass: IndexedDbRiderStore },
  ],
};
