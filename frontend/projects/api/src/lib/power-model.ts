import { InjectionToken } from '@angular/core';

/**
 * How Quest estimates power. The bike reports cadence and resistance but not power, so every
 * watt shown, recorded or summed comes from this one model (ADR 0004).
 */
export interface PowerModel {
  /** The estimated power in watts at a resistance and a cadence in rpm; 0 at 0 rpm. */
  watts(resistance: number, cadence: number): number;
}

export const POWER_MODEL = new InjectionToken<PowerModel>('POWER_MODEL');
