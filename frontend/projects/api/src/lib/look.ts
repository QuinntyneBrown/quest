import { InjectionToken } from '@angular/core';

/**
 * How a rider looks on screen: their height, their build and the colours of their gear. It is
 * drawn and nothing else: no rule of the ride reads it.
 */
export interface Look {
  readonly id: string;
  /** The look in words, which is its name for a screen reader. */
  readonly name: string;
  readonly height: 'tall' | 'short';
  readonly build: 'muscular' | 'slim';
  /** The helmet's colour, as `#rrggbb`. The bike's frame matches it. */
  readonly helmet: string;
  /** The kit's colour, as `#rrggbb`. */
  readonly kit: string;
}

/** Why the looks could not be given. `unavailable`: the list could not be read. */
export type LookErrorCode = 'unavailable';

/** A refusal by the look catalog. A screen branches on `code`. */
export class LookError extends Error {
  constructor(readonly code: LookErrorCode) {
    super('The looks are ' + code);
    this.name = 'LookError';
  }
}

/** The looks shipped with Quest. */
export interface LookCatalog {
  /** Every look, in the order they are offered; the first is the one a new rider has. */
  list(): Promise<Look[]>;
}

export const LOOK_CATALOG = new InjectionToken<LookCatalog>('LOOK_CATALOG');
