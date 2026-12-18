import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { RIDER_STORE } from '@quest/api';

/**
 * Sends a page to the riders page while nobody is riding, so no ride starts without a rider.
 * A device whose storage cannot be read goes there too: the riders page says what is wrong.
 */
export const riderGuard: CanActivateFn = async () => {
  const riders = inject(Router).parseUrl('/riders');
  try {
    return (await inject(RIDER_STORE).restore()) ? true : riders;
  } catch {
    return riders;
  }
};
