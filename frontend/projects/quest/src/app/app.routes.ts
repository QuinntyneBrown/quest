import type { Routes } from '@angular/router';

const TITLE = ' · Quest';

/** Every route is lazy, so the first screen loads only itself. */
export const routes: Routes = [
  {
    path: 'riders',
    title: "Who's riding" + TITLE,
    loadComponent: () => import('./pages/riders/riders').then((m) => m.RidersPage),
  },
  // Every page that needs a rider; an address none of them has falls through to not-found.
  { path: '', loadChildren: () => import('./rider.routes').then((m) => m.riderRoutes) },
  {
    path: '**',
    title: 'Not found' + TITLE,
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
