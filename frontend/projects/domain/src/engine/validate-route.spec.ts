import { validateRoute } from './validate-route';

const route = (change: Record<string, unknown> = {}) => ({
  id: 'test-route',
  name: 'Test route',
  description: 'A route for the tests.',
  laps: 2,
  segments: [
    { kind: 'warm-up', seconds: 60, targetResistance: 10 },
    { kind: 'work', seconds: 30, targetResistance: 24 },
    { kind: 'recovery', seconds: 30, targetResistance: 12 },
    { kind: 'cool-down', seconds: 60, targetResistance: 8 },
  ],
  ...change,
});
const segments = (change: Record<string, unknown>, at = 1) =>
  route().segments.map((segment, index) => (index === at ? { ...segment, ...change } : segment));

describe('validateRoute', () => {
  it('accepts a route with every field in range', () => {
    expect(validateRoute(route())).toBeNull();
    expect(validateRoute(route({ laps: 1 }))).toBeNull();
    expect(
      validateRoute(route({ segments: segments({ targetResistance: 1, seconds: 1 }) })),
    ).toBeNull();
    expect(validateRoute(route({ segments: segments({ targetResistance: 32 }) }))).toBeNull();
  });

  // L2-004 AC2: each refusal names the route and the field.
  it.each([
    ['no segment', { segments: [] }, 'no-segments', 'segments'],
    ['segments that are not a list', { segments: 'none' }, 'no-segments', 'segments'],
    [
      'a kind other than the four',
      { segments: segments({ kind: 'sprint' }) },
      'unknown-kind',
      'segments[1].kind',
    ],
    [
      'a missing kind',
      { segments: segments({ kind: undefined }) },
      'unknown-kind',
      'segments[1].kind',
    ],
    [
      'a duration under 1 second',
      { segments: segments({ seconds: 0 }, 2) },
      'duration',
      'segments[2].seconds',
    ],
    [
      'a duration that is not whole seconds',
      { segments: segments({ seconds: 1.5 }) },
      'duration',
      'segments[1].seconds',
    ],
    [
      'a duration that is not a number',
      { segments: segments({ seconds: '30' }) },
      'duration',
      'segments[1].seconds',
    ],
    [
      'a target resistance of 0',
      { segments: segments({ targetResistance: 0 }) },
      'target-resistance',
      'segments[1].targetResistance',
    ],
    [
      'a target resistance of 33',
      { segments: segments({ targetResistance: 33 }, 3) },
      'target-resistance',
      'segments[3].targetResistance',
    ],
    [
      'a target resistance that is not whole',
      { segments: segments({ targetResistance: 12.5 }) },
      'target-resistance',
      'segments[1].targetResistance',
    ],
    ['fewer than 1 lap', { laps: 0 }, 'laps', 'laps'],
    ['laps that are not whole', { laps: 1.5 }, 'laps', 'laps'],
    ['no laps', { laps: undefined }, 'laps', 'laps'],
    ['a scenery field', { scenery: 'lakeside' }, 'scenery', 'scenery'],
    ['a scenery field under another name', { sceneryId: 'lakeside' }, 'scenery', 'sceneryId'],
    [
      'a scenery field in a segment',
      { segments: segments({ scenery: 'alpine' }) },
      'scenery',
      'segments[1].scenery',
    ],
    ['no name', { name: ' ' }, 'missing', 'name'],
    ['no description', { description: undefined }, 'missing', 'description'],
  ])('refuses a route with %s', (_, change, code, field) => {
    expect(validateRoute(route(change))).toEqual({ code, routeId: 'test-route', field });
  });

  it('refuses a route without an ID, and says so', () => {
    expect(validateRoute(route({ id: '' }))).toEqual({ code: 'missing', routeId: '', field: 'id' });
    expect(validateRoute(route({ id: 'Not A Slug' }))?.field).toBe('id');
  });

  it.each([null, undefined, 'route', 3, []])('refuses %j, which is not a route', (input) => {
    expect(validateRoute(input)).toEqual({ code: 'missing', routeId: '', field: 'id' });
  });

  it('reports the first problem, in the order of the file', () => {
    const bad = route({ laps: 0, segments: segments({ kind: 'sprint', seconds: 0 }) });
    expect(validateRoute(bad)?.field).toBe('laps');
  });
});
