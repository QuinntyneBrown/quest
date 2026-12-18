import type { Routes } from '@angular/router';

const TITLE = ' · Quest';

/** A page whose slice has not been built yet: its heading, until that slice replaces the route. */
const placeholder = (heading: string) => ({
  title: heading + TITLE,
  data: { heading },
  loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
});

/** Every route is lazy, so the first screen loads only itself. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', ...placeholder('Routes') },
  { path: 'riders', ...placeholder("Who's riding") },
  {
    path: 'routes/:id/ride',
    loadChildren: () => import('./ride/ride.routes').then((m) => m.rideRoutes),
  },
  { path: 'routes/:id', ...placeholder('Route') },
  { path: 'playlist', ...placeholder('Playlist') },
  { path: 'history', ...placeholder('Ride history') },
  { path: 'rides/:id', ...placeholder('Ride summary') },
  { path: 'unsupported', ...placeholder('Quest needs Chrome or Edge') },
  {
    path: '**',
    title: 'Not found' + TITLE,
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
