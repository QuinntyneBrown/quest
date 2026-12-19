import { SceneryError } from '@quest/api';
import { type FetchJson, HttpSceneryCatalog } from './http-scenery-catalog';

const scenery = (id: string, more: object = {}) => ({
  id,
  name: 'Name of ' + id,
  place: 'A place',
  picture: 'A picture in words.',
  thumbnail: `scenery/${id}.jpg`,
  ...more,
});
const serving =
  (file: unknown, calls: string[] = []): FetchJson =>
  async (path) => {
    calls.push(path);
    return { ok: true, json: async () => file };
  };
const code = (attempt: Promise<unknown>) =>
  attempt.then(
    () => null,
    (error: unknown) => (error instanceof SceneryError ? error.code : error),
  );

describe('HttpSceneryCatalog', () => {
  it('lists the sceneries in the order of the file', async () => {
    const catalog = new HttpSceneryCatalog(
      serving({ sceneries: [scenery('lakeside'), scenery('alpine')] }),
    );
    expect((await catalog.list()).map((entry) => entry.id)).toEqual(['lakeside', 'alpine']);
    expect((await catalog.list())[0]).toEqual(scenery('lakeside'));
  });

  it('reads the list once for the session', async () => {
    const calls: string[] = [];
    const catalog = new HttpSceneryCatalog(serving({ sceneries: [scenery('lakeside')] }, calls));
    await catalog.list();
    await catalog.list();
    expect(calls).toEqual(['scenery/index.json']);
  });

  it('keeps only the fields of a scenery', async () => {
    const catalog = new HttpSceneryCatalog(
      serving({ sceneries: [scenery('lakeside', { script: 'x' })] }),
    );
    expect(await catalog.list()).toEqual([scenery('lakeside')]);
  });

  it('keeps the folder of a scenery’s 3D files, when it has one', async () => {
    const catalog = new HttpSceneryCatalog(
      serving({
        sceneries: [scenery('lakeside', { assets: 'scenery/lakeside' }), scenery('alpine')],
      }),
    );
    const [lakeside, alpine] = await catalog.list();
    expect(lakeside.assets).toBe('scenery/lakeside');
    expect('assets' in alpine).toBe(false);
  });

  it.each([
    ['is not there', null],
    [
      'points its 3D files at another origin',
      { sceneries: [scenery('lakeside', { assets: 'https://example.com/lakeside' })] },
    ],
    [
      'points its 3D files outside the scenery folder',
      { sceneries: [scenery('lakeside', { assets: 'scenery/../routes' })] },
    ],
    ['has no list', {}],
    ['lists nothing', { sceneries: [] }],
    ['holds something that is not a scenery', { sceneries: [scenery('lakeside'), 'alpine'] }],
    ['holds a scenery with no name', { sceneries: [scenery('lakeside', { name: '' })] }],
    ['repeats an ID', { sceneries: [scenery('lakeside'), scenery('lakeside')] }],
    [
      'points a picture at another origin',
      { sceneries: [scenery('lakeside', { thumbnail: 'https://example.com/lakeside.jpg' })] },
    ],
    [
      'points a picture outside the scenery folder',
      { sceneries: [scenery('lakeside', { thumbnail: 'scenery/../routes/index.json' })] },
    ],
  ])('refuses a list that %s', async (_what, file) => {
    expect(await code(new HttpSceneryCatalog(serving(file)).list())).toBe('unavailable');
  });

  it('refuses when the file cannot be fetched, and reads again on the next try', async () => {
    let online = false;
    const catalog = new HttpSceneryCatalog(async () => {
      if (!online) throw new Error('offline');
      return { ok: true, json: async () => ({ sceneries: [scenery('lakeside')] }) };
    });
    expect(await code(catalog.list())).toBe('unavailable');
    online = true;
    expect(await catalog.list()).toHaveLength(1);
  });

  it('refuses a response that is not OK', async () => {
    const catalog = new HttpSceneryCatalog(async () => ({ ok: false, json: async () => ({}) }));
    expect(await code(catalog.list())).toBe('unavailable');
  });
});
