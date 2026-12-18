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
        title: 'Ready to ride · Quest',
        loadComponent: () => import('../pages/ride-setup/ride-setup').then((m) => m.RideSetupPage),
      },
    ],
  },
];
