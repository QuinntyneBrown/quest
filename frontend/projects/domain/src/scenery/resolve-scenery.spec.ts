import type { Scenery } from '@quest/api';
import { resolveScenery } from './resolve-scenery';

const scenery = (id: string): Scenery => ({
  id,
  name: id,
  place: '',
  picture: '',
  thumbnail: `scenery/${id}.jpg`,
});
const list = [scenery('lakeside'), scenery('alpine'), scenery('coast')];

describe('resolveScenery', () => {
  it('gives the first scenery to a rider who has never chosen one', () => {
    expect(resolveScenery({ sceneryId: null }, list)?.id).toBe('lakeside');
  });

  it('gives the scenery the rider chose last', () => {
    expect(resolveScenery({ sceneryId: 'coast' }, list)?.id).toBe('coast');
  });

  it('gives the first scenery when the one chosen is no longer shipped', () => {
    expect(resolveScenery({ sceneryId: 'moon' }, list)?.id).toBe('lakeside');
  });

  it('gives the first scenery when nobody is riding', () => {
    expect(resolveScenery(null, list)?.id).toBe('lakeside');
  });

  it('gives none when there are no sceneries', () => {
    expect(resolveScenery({ sceneryId: 'coast' }, [])).toBeNull();
  });
});
