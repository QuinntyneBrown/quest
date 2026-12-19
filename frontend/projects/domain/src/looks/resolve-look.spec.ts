import type { Look } from '@quest/api';
import { resolveLook } from './resolve-look';

const look = (id: string): Look => ({
  id,
  name: id,
  height: 'tall',
  build: 'slim',
  helmet: '#000000',
  kit: '#ffffff',
});
const looks = [look('red'), look('green'), look('blue')];

describe('resolveLook', () => {
  it('gives the first look to a rider who has never chosen one', () => {
    expect(resolveLook({ lookId: null }, looks)?.id).toBe('red');
  });

  it('gives the look the rider chose', () => {
    expect(resolveLook({ lookId: 'blue' }, looks)?.id).toBe('blue');
  });

  it('gives the first look when the one chosen is no longer shipped', () => {
    expect(resolveLook({ lookId: 'gold' }, looks)?.id).toBe('red');
  });

  it('gives the first look when nobody is riding, and none when there are no looks', () => {
    expect(resolveLook(null, looks)?.id).toBe('red');
    expect(resolveLook({ lookId: 'blue' }, [])).toBeNull();
  });
});
