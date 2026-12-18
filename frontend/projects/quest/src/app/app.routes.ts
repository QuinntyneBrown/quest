import type { Routes } from '@angular/router';
import { riderGuard } from './rider.guard';

const TITLE = ' · Quest';

/** A page whose slice has not been built yet: its heading, until that slice replaces the route. */
const placeholder = (heading: string) => ({
  title: heading + TITLE,
  data: { heading },
  loadComponent: () => import('./pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
});

/** A page that needs to know who is riding. */
const forRider = { canActivate: [riderGuard] };

/** Every route is lazy, so the first screen loads only itself. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', ...forRider, ...placeholder('Routes') },
  {
    path: 'riders',
    title: "Who's riding" + TITLE,
    loadComponent: () => import('./pages/riders/riders').then((m) => m.RidersPage),
  },
  {
    path: 'routes/:id/ride',
    ...forRider,
    loadChildren: () => import('./ride/ride.routes').then((m) => m.rideRoutes),
  },
  { path: 'routes/:id', ...forRider, ...placeholder('Route') },
  { path: 'playlist', ...forRider, ...placeholder('Playlist') },
  { path: 'history', ...forRider, ...placeholder('Ride history') },
  { path: 'rides/:id', ...forRider, ...placeholder('Ride summary') },
  { path: 'unsupported', ...placeholder('Quest needs Chrome or Edge') },
  {
    path: '**',
    title: 'Not found' + TITLE,
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
