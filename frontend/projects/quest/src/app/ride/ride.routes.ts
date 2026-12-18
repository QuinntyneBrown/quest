import type { Routes } from '@angular/router';
import { provideBikeLink } from '@quest/domain/bluetooth';

/**
 * The ride flow. Its parent route provides the bike link and, as they are built, the ride's
 * other services, so their code stays out of the first screen and their state goes when the
 * rider leaves the flow.
 */
export const rideRoutes: Routes = [
  {
    path: '',
    providers: [provideBikeLink()],
    children: [
      {
        path: '',
        title: 'Ride setup · Quest',
        data: { heading: 'Ride setup' },
        loadComponent: () =>
          import('../pages/placeholder/placeholder').then((m) => m.PlaceholderPage),
      },
    ],
  },
];
