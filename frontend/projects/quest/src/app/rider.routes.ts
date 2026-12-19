import { provideEnvironmentInitializer } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  BESTS,
  LEADERBOARD,
  LOOK_CATALOG,
  RIDE_STORE,
  ROUTE_CATALOG,
  SCENERY_CATALOG,
} from '@quest/api';
import { HttpLookCatalog } from '@quest/domain/looks';
import { BestService, IndexedDbRideStore, LeaderboardService } from '@quest/domain/rides';
import { HttpRouteCatalog } from '@quest/domain/routes';
import { HttpSceneryCatalog } from '@quest/domain/scenery';
import { recoverRides } from './ride/recover-rides';
import { RecoveredRideNotice } from './ride/recovered-ride-notice';
import { riderGuard } from './rider.guard';

const TITLE = ' · Quest';

/** A page whose slice has not been built yet: its heading, until that slice replaces the route. */
const placeholder = (heading: string) => ({
  title: heading + TITLE,
  data: { heading },
  loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
});

/**
 * The pages that need to know who is riding. They share one route catalog, bound here and not in
 * the root, so its code loads with the first of these pages and the routes are read once.
 */
export const riderRoutes: Routes = [
  {
    path: '',
    canActivate: [riderGuard],
    loadComponent: () => import('./pages/rider-shell/rider-shell').then((m) => m.RiderShell),
    providers: [
      { provide: ROUTE_CATALOG, useClass: HttpRouteCatalog },
      { provide: SCENERY_CATALOG, useClass: HttpSceneryCatalog },
      { provide: LOOK_CATALOG, useClass: HttpLookCatalog },
      { provide: RIDE_STORE, useClass: IndexedDbRideStore },
      { provide: BESTS, useClass: BestService },
      { provide: LEADERBOARD, useClass: LeaderboardService },
      RecoveredRideNotice,
      // Once, as the rider's pages first load: keep the rides that were cut short.
      provideEnvironmentInitializer(() => void recoverRides()),
    ],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Routes' + TITLE,
        loadComponent: () => import('./pages/home/home').then((m) => m.HomePage),
      },
      {
        path: 'routes/:id/ride',
        loadChildren: () => import('./ride/ride.routes').then((m) => m.rideRoutes),
      },
      {
        path: 'routes/:id',
        title: 'Route' + TITLE,
        loadComponent: () =>
          import('./pages/route-details/route-details').then((m) => m.RouteDetailsPage),
      },
      { path: 'playlist', ...placeholder('Playlist') },
      {
        path: 'history',
        title: 'Ride history' + TITLE,
        loadComponent: () => import('./pages/history/history').then((m) => m.HistoryPage),
      },
      {
        path: 'rides/:id',
        title: 'Ride summary' + TITLE,
        loadComponent: () => import('./pages/summary/summary').then((m) => m.SummaryPage),
      },
    ],
  },
];
