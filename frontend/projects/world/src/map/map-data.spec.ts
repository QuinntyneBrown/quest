import { mapData } from './map-data';

const square = [
  [0, 0, 0],
  [100, 0, 0],
  [100, 0, 100],
  [0, 0, 100],
];
const mapFile = {
  shore: [
    [-20, -50],
    [-20, 150],
  ],
  bounds: { minX: -50, maxX: 150, minZ: -50, maxZ: 150 },
};

describe('mapData', () => {
  it('builds the loop the 3D scene rides, as points close together', () => {
    const data = mapData({ points: square }, mapFile);
    expect(data.path.length).toBeGreaterThan(300);
    expect(data.loop.length).toBe(Math.ceil(data.path.length / 4));
    expect(data.loop[0][0]).toBeCloseTo(0, 6);
    expect(data.loop[0][1]).toBeCloseTo(0, 6);
  });

  it('keeps the water’s edge and the bounds', () => {
    const data = mapData({ points: square }, mapFile);
    expect(data.shore).toEqual(mapFile.shore);
    expect(data.bounds).toEqual(mapFile.bounds);
  });

  it('takes a scenery with no water', () => {
    expect(mapData({ points: square }, { ...mapFile, shore: [] }).shore).toEqual([]);
  });

  it.each([
    ['no path', null, mapFile],
    ['too few points to loop', { points: square.slice(0, 2) }, mapFile],
    ['a point that is not three numbers', { points: [...square, [1, 2]] }, mapFile],
    ['no map', { points: square }, null],
    ['no bounds', { points: square }, { shore: [] }],
    [
      'bounds with no width',
      { points: square },
      { shore: [], bounds: { ...mapFile.bounds, maxX: -50 } },
    ],
    ['a shore that is not points', { points: square }, { ...mapFile, shore: ['west'] }],
  ])('refuses %s', (_what, pathFile, map) => {
    expect(() => mapData(pathFile, map)).toThrow();
  });
});
