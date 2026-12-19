import { mapData } from './map-data';
import { type LayerCanvas, MapLayerCache } from './map-layer-cache';

const data = mapData(
  {
    points: [
      [0, 0, 0],
      [100, 0, 0],
      [100, 0, 100],
      [0, 0, 100],
    ],
  },
  {
    shore: [
      [-20, -50],
      [-20, 150],
    ],
    bounds: { minX: -50, maxX: 150, minZ: -50, maxZ: 150 },
  },
);
const colours = { land: '#222', water: '#123', street: '#444' };

/** A canvas that counts what is drawn on it. */
function fakeCanvases() {
  const made: (LayerCanvas & { calls: string[] })[] = [];
  const make = (width: number, height: number) => {
    const calls: string[] = [];
    const context = new Proxy(
      {},
      {
        get: (_target, name) => (name === 'canvas' ? undefined : () => calls.push(String(name))),
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D;
    const canvas = { width, height, calls, getContext: () => context };
    made.push(canvas);
    return canvas;
  };
  return { made, make };
}

describe('MapLayerCache', () => {
  it('draws nothing until the layer is asked for', () => {
    const { made, make } = fakeCanvases();
    new MapLayerCache(data, colours, make);
    expect(made).toHaveLength(0);
  });

  it('draws the layer once, and gives the same picture every time after', () => {
    // L2-033 AC4
    const { made, make } = fakeCanvases();
    const cache = new MapLayerCache(data, colours, make);
    const first = cache.layer();
    const drawn = made[0].calls.length;
    expect(drawn).toBeGreaterThan(5);
    for (let frame = 0; frame < 100; frame++) expect(cache.layer()?.canvas).toBe(first?.canvas);
    expect(made).toHaveLength(1);
    expect(made[0].calls.length).toBe(drawn);
  });

  it('sizes the layer to the land, two pixels to the metre', () => {
    const { made, make } = fakeCanvases();
    const layer = new MapLayerCache(data, colours, make).layer();
    expect(layer?.scale).toBe(2);
    expect([made[0].width, made[0].height]).toEqual([400, 400]);
  });

  it('draws a large land smaller, never wider than 1400 px', () => {
    const { made, make } = fakeCanvases();
    const large = { ...data, bounds: { minX: 0, maxX: 2800, minZ: 0, maxZ: 1400 } };
    const layer = new MapLayerCache(large, colours, make).layer();
    expect(layer?.scale).toBe(0.5);
    expect([made[0].width, made[0].height]).toEqual([1400, 700]);
  });

  it('fills the water where there is a shore, and not where there is none', () => {
    const wet = fakeCanvases();
    new MapLayerCache(data, colours, wet.make).layer();
    const dry = fakeCanvases();
    new MapLayerCache({ ...data, shore: [] }, colours, dry.make).layer();
    expect(wet.made[0].calls.filter((call) => call === 'fill')).toHaveLength(1);
    expect(dry.made[0].calls.filter((call) => call === 'fill')).toHaveLength(0);
  });

  it('lets the picture go when it is released, and draws it again if asked', () => {
    const { made, make } = fakeCanvases();
    const cache = new MapLayerCache(data, colours, make);
    cache.layer();
    cache.release();
    expect([made[0].width, made[0].height]).toEqual([0, 0]);
    cache.layer();
    expect(made).toHaveLength(2);
  });

  it('gives no layer where a canvas cannot be drawn on', () => {
    const cache = new MapLayerCache(data, colours, (width, height) => ({
      width,
      height,
      getContext: () => null,
    }));
    expect(cache.layer()).toBeNull();
  });
});
