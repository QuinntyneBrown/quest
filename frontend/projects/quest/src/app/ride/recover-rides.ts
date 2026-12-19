import { inject } from '@angular/core';
import { RIDER_STORE, RIDE_STORE } from '@quest/api';
import { RideLock } from '@quest/domain/rides';
import { RecoveredRideNotice } from './recovered-ride-notice';

/**
 * Closes the rides that a reload, a closed tab or a flat battery cut short, as ended early, and
 * tells the rider if one of them was theirs. It runs once, when the rider's pages first load. A
 * ride being ridden in another tab is left alone. A device that cannot be read recovers nothing
 * now; the rides stay open and are recovered the next time Quest opens.
 */
export async function recoverRides(): Promise<void> {
  const rides = inject(RIDE_STORE);
  const riders = inject(RIDER_STORE);
  const notice = inject(RecoveredRideNotice);
  const lock = new RideLock();
  try {
    const recovered = await rides.recoverOpen((rideId) => lock.isLive(rideId));
    const rider = await riders.restore();
    if (rider && recovered.some((ride) => ride.riderId === rider.id)) notice.show();
  } catch {
    // Nothing to say: the ride's samples are still on the device.
  }
}
