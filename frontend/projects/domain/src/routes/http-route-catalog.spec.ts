import { RouteError } from '@quest/api';
import { HttpRouteCatalog } from './http-route-catalog';

const pyramid = {
  id: 'pyramid-30',
  name: 'Pyramid 30',
  description: 'Short, long, short.',
  laps: 3,
  segments: [{ kind: 'work', seconds: 60, targetResistance: 20 }],
};
const tabata = { ...pyramid, id: 'tabata-ladder-20', name: 'Tabata Ladder 20' };

describe('HttpRouteCatalog', () => {
  let files: Record<string, unknown>;
  let fetched: string[];
  let catalog: HttpRouteCatalog;
  const error = (attempt: Promise<unknown>) =>
    attempt.then(
      () => null,
      (thrown: unknown) => thrown,
    );

  beforeEach(() => {
    files = {
      'routes/index.json': { routes: ['pyramid-30', 'tabata-ladder-20'] },
      'routes/pyramid-30.json': pyramid,
      'routes/tabata-ladder-20.json': tabata,
    };
    fetched = [];
    catalog = new HttpRouteCatalog(async (path) => {
      fetched.push(path);
      if (!(path in files)) return { ok: false, json: async () => null };
      return { ok: true, json: async () => files[path] };
    });
  });

  it('lists the shipped routes in the order of the index', async () => {
    expect((await catalog.list()).map((route) => route.name)).toEqual([
      'Pyramid 30',
      'Tabata Ladder 20',
    ]);
  });

  it('gets one route by its ID, and null for one that is not shipped', async () => {
    expect(await catalog.get('tabata-ladder-20')).toEqual(tabata);
    expect(await catalog.get('nowhere')).toBeNull();
  });

  it('fetches each file once for the session', async () => {
    await catalog.list();
    await catalog.get('pyramid-30');
    await catalog.list();
    expect(fetched).toEqual([
      'routes/index.json',
      'routes/pyramid-30.json',
      'routes/tabata-ladder-20.json',
    ]);
  });

  it('refuses a shipped route that does not pass validation, naming the route and the field', async () => {
    files['routes/pyramid-30.json'] = { ...pyramid, laps: 0 };
    const refusal = await error(catalog.list());
    expect(refusal).toBeInstanceOf(RouteError);
    expect(refusal).toMatchObject({ code: 'laps', routeId: 'pyramid-30', field: 'laps' });
  });

  it('refuses a file whose ID is not the one the index names', async () => {
    files['routes/pyramid-30.json'] = { ...pyramid, id: 'other' };
    expect(await error(catalog.list())).toMatchObject({
      code: 'missing',
      routeId: 'pyramid-30',
      field: 'id',
    });
  });

  it.each([
    ['the index cannot be fetched', () => delete files['routes/index.json'], ''],
    [
      'a route file cannot be fetched',
      () => delete files['routes/tabata-ladder-20.json'],
      'tabata-ladder-20',
    ],
    [
      'the index is not a list of routes',
      () => (files['routes/index.json'] = { routes: 'all' }),
      '',
    ],
  ])('refuses with unavailable when %s', async (_, arrange, routeId) => {
    arrange();
    expect(await error(catalog.list())).toMatchObject({ code: 'unavailable', routeId });
  });

  it('tries again after a failure', async () => {
    const kept = files['routes/index.json'];
    delete files['routes/index.json'];
    await error(catalog.list());
    files['routes/index.json'] = kept;
    expect(await catalog.list()).toHaveLength(2);
  });
});
