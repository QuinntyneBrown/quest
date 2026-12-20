import type { RidePage } from '../pages/ride/ride';
import type { Routes } from '@angular/router';
import { RideFlow } from './ride-flow';

/** The ride flow: one parent, `RideFlow`, which owns the bike link for the pages inside it. */
export const rideRoutes: Routes = [
  {
    path: '',
    component: RideFlow,
    children: [
      {
        path: '',
        title: 'Ready to ride · Quest',
        loadComponent: () => import('../pages/ride-setup/ride-setup').then((m) => m.RideSetupPage),
      },
      {
        path: 'scenery',
        title: 'Choose a scenery · Quest',
        loadComponent: () => import('../pages/scenery/scenery').then((m) => m.SceneryPage),
      },
      {
        path: 'look',
        title: 'Choose your look · Quest',
        loadComponent: () => import('../pages/look/look').then((m) => m.LookPage),
      },
      {
        path: 'riding',
        canDeactivate: [(ride: RidePage) => ride.canLeave()],
        title: 'Riding · Quest',
        loadComponent: () => import('../pages/ride/ride').then((m) => m.RidePage),
      },
    ],
  },
];
