import { InjectionToken } from '@angular/core';

/** What a segment asks of the rider. */
export type SegmentKind = 'warm-up' | 'work' | 'recovery' | 'cool-down';

/** One part of a route: a kind, a duration and the target resistance the bike is set to. */
export interface Segment {
  readonly kind: SegmentKind;
  readonly seconds: number;
  /** From 1 to 32. */
  readonly targetResistance: number;
}

/**
 * A workout, written by hand and shipped with Quest. Warm-up segments run once at the start and
 * cool-down segments once at the end; the segments between them repeat once per lap. A route
 * says nothing about scenery, which the rider chooses.
 */
export interface Route {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly laps: number;
  readonly segments: readonly Segment[];
}

/** One stretch of a ride, in the order it is ridden: a segment of the route, on its lap. */
export interface TimelineEntry {
  /** Its place in the ride, from 0. */
  readonly index: number;
  /** The second of the ride it starts at. */
  readonly start: number;
  readonly seconds: number;
  readonly kind: SegmentKind;
  readonly targetResistance: number;
  /** The lap it belongs to, from 1; 0 for the warm-up and the cool-down. */
  readonly lap: number;
}

/**
 * Why a route was refused. `unavailable`: its file could not be read. The others say what is
 * wrong with it: a field that is `missing`, `no-segments`, an `unknown-kind`, a `duration`
 * under 1 second, a `target-resistance` outside 1 to 32, `laps` under 1, or a `scenery` field.
 */
export type RouteErrorCode =
  | 'unavailable'
  | 'missing'
  | 'no-segments'
  | 'unknown-kind'
  | 'duration'
  | 'target-resistance'
  | 'laps'
  | 'scenery';

/** A refusal of a route. It names the route and the field, such as `segments[3].seconds`. */
export class RouteError extends Error {
  constructor(
    readonly code: RouteErrorCode,
    readonly routeId: string,
    readonly field: string,
  ) {
    super(`Route "${routeId}" was refused: ${code}${field ? ' at ' + field : ''}`);
    this.name = 'RouteError';
  }
}

/** The routes shipped with Quest. */
export interface RouteCatalog {
  /** Every route, in the order they are offered. */
  list(): Promise<Route[]>;
  /** One route, or `null` when no such route is shipped. */
  get(id: string): Promise<Route | null>;
}

export const ROUTE_CATALOG = new InjectionToken<RouteCatalog>('ROUTE_CATALOG');
