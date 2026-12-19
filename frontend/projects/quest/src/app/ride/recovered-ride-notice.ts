import { Injectable, signal } from '@angular/core';

/**
 * Whether to tell the rider that a ride of theirs was cut short and has been kept. The rider's
 * pages share it, so the notice shows on whichever of them the rider lands on.
 */
@Injectable()
export class RecoveredRideNotice {
  private readonly showing = signal(false);
  readonly shown = this.showing.asReadonly();

  show(): void {
    this.showing.set(true);
  }

  dismiss(): void {
    this.showing.set(false);
  }
}
