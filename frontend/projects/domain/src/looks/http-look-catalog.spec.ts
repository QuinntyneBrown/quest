import { LookError } from '@quest/api';
import { type FetchJson, HttpLookCatalog } from './http-look-catalog';

const look = (id: string, more: object = {}) => ({
  id,
  name: 'Name of ' + id,
  height: 'tall',
  build: 'slim',
  helmet: '#e5322b',
  kit: '#1f2a33',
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
    (error: unknown) => (error instanceof LookError ? error.code : error),
  );

describe('HttpLookCatalog', () => {
  it('lists the looks in the order of the file, once for the session', async () => {
    const calls: string[] = [];
    const catalog = new HttpLookCatalog(serving({ looks: [look('red'), look('green')] }, calls));
    expect((await catalog.list()).map((entry) => entry.id)).toEqual(['red', 'green']);
    await catalog.list();
    expect(calls).toEqual(['looks.json']);
  });

  it('keeps only the fields of a look', async () => {
    const catalog = new HttpLookCatalog(serving({ looks: [look('red', { onload: 'x' })] }));
    expect(await catalog.list()).toEqual([look('red')]);
  });

  it.each([
    ['is not there', null],
    ['has no list', {}],
    ['lists nothing', { looks: [] }],
    ['holds something that is not a look', { looks: [look('red'), 'green'] }],
    ['holds a look with no name', { looks: [look('red', { name: '' })] }],
    ['holds a height it does not know', { looks: [look('red', { height: 'giant' })] }],
    ['holds a build it does not know', { looks: [look('red', { build: 'huge' })] }],
    ['holds a colour that is not a hex colour', { looks: [look('red', { helmet: 'red' })] }],
    [
      'holds a colour with more than a colour in it',
      { looks: [look('red', { kit: '#1f2a33;background:url(https://example.com)' })] },
    ],
    ['repeats an ID', { looks: [look('red'), look('red')] }],
  ])('refuses a file that %s', async (_what, file) => {
    expect(await code(new HttpLookCatalog(serving(file)).list())).toBe('unavailable');
  });

  it('refuses when the file cannot be fetched, and reads again on the next try', async () => {
    let online = false;
    const catalog = new HttpLookCatalog(async () => {
      if (!online) throw new Error('offline');
      return { ok: true, json: async () => ({ looks: [look('red')] }) };
    });
    expect(await code(catalog.list())).toBe('unavailable');
    online = true;
    expect(await catalog.list()).toHaveLength(1);
  });
});
