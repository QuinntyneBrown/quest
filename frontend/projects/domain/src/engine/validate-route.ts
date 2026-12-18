// This file is also run by Node, in tools/validate-routes.mjs, before every build. Keep it free
// of imports that have a value at run time, and of TypeScript that cannot simply be erased.
import type { Route, RouteErrorCode, SegmentKind } from '@quest/api';

/** What is wrong with a route: which route, and which field, such as `segments[3].seconds`. */
export interface RouteRefusal {
  readonly code: Exclude<RouteErrorCode, 'unavailable'>;
  readonly routeId: string;
  readonly field: string;
}

const KINDS: readonly SegmentKind[] = ['warm-up', 'work', 'recovery', 'cool-down'];
const MIN_RESISTANCE = 1;
const MAX_RESISTANCE = 32;
/** An ID is part of an address: lower-case letters, digits and hyphens. */
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';
const isWhole = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
/** A route holds no scenery, under any name. */
const sceneryField = (value: Record<string, unknown>) =>
  Object.keys(value).find((key) => key.toLowerCase().includes('scenery'));

/**
 * Checks a route file. It refuses a route with no segment, a segment kind other than the four,
 * a duration under 1 second, a target resistance outside 1 to 32, fewer than 1 lap, or any
 * scenery field, and names the route and the field. `null` means the route is fine. The first
 * problem is reported, in the order of the file.
 */
export function validateRoute(input: unknown): RouteRefusal | null {
  if (!isRecord(input) || typeof input['id'] !== 'string' || !ID.test(input['id']))
    return {
      code: 'missing',
      routeId: isRecord(input) ? String(input['id'] ?? '') : '',
      field: 'id',
    };
  const routeId = input['id'];
  const refuse = (code: RouteRefusal['code'], field: string): RouteRefusal => ({
    code,
    routeId,
    field,
  });

  const scenery = sceneryField(input);
  if (scenery) return refuse('scenery', scenery);
  if (!isText(input['name'])) return refuse('missing', 'name');
  if (!isText(input['description'])) return refuse('missing', 'description');
  if (!isWhole(input['laps'], 1)) return refuse('laps', 'laps');

  const segments = input['segments'];
  if (!Array.isArray(segments) || segments.length === 0) return refuse('no-segments', 'segments');
  for (const [index, segment] of segments.entries()) {
    const at = `segments[${index}]`;
    if (!isRecord(segment)) return refuse('unknown-kind', at + '.kind');
    const sceneryInSegment = sceneryField(segment);
    if (sceneryInSegment) return refuse('scenery', `${at}.${sceneryInSegment}`);
    if (!KINDS.includes(segment['kind'] as SegmentKind))
      return refuse('unknown-kind', at + '.kind');
    if (!isWhole(segment['seconds'], 1)) return refuse('duration', at + '.seconds');
    if (!isWhole(segment['targetResistance'], MIN_RESISTANCE, MAX_RESISTANCE))
      return refuse('target-resistance', at + '.targetResistance');
  }
  return null;
}

/** Tells TypeScript that a route which passed `validateRoute` is a `Route`. */
export function isRoute(input: unknown): input is Route {
  return validateRoute(input) === null;
}
