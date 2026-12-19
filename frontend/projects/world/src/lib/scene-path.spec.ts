import { type PathPoint, ScenePath } from './scene-path';

/** A circle of 100 m radius on the ground, as 16 control points. */
const circle: PathPoint[] = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2;
  return { x: Math.sin(angle) * 100, y: 0, z: Math.cos(angle) * 100 };
});
const far = (a: PathPoint, b: PathPoint) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('ScenePath', () => {
  const path = new ScenePath(circle);

  it('is as long as the loop it draws', () => {
    // A circle of 100 m radius is 628.3 m round.
    expect(path.length).toBeGreaterThan(620);
    expect(path.length).toBeLessThan(630);
  });

  it('starts at its first point, and goes through the others', () => {
    expect(far(path.pose(0), circle[0])).toBeLessThan(0.001);
    expect(far(path.pose(path.length / 4), circle[4])).toBeLessThan(1);
    expect(far(path.pose(path.length / 2), circle[8])).toBeLessThan(1);
  });

  it('wraps at its length: there is no end to come to', () => {
    // L2-008 AC1
    expect(far(path.pose(path.length), path.pose(0))).toBeLessThan(0.001);
    expect(far(path.pose(path.length + 37), path.pose(37))).toBeLessThan(0.001);
    expect(far(path.pose(51 * path.length + 120), path.pose(120))).toBeLessThan(0.001);
  });

  it('goes on smoothly across the join', () => {
    const before = path.pose(path.length - 0.5);
    const after = path.pose(path.length + 0.5);
    expect(far(before, after)).toBeLessThan(1.01);
    expect(Math.abs(before.heading - after.heading)).toBeLessThan(0.05);
  });

  it('moves a metre for a metre, all the way round', () => {
    for (let distance = 0; distance < path.length; distance += 25)
      expect(far(path.pose(distance), path.pose(distance + 1))).toBeCloseTo(1, 1);
  });

  it('faces the way the path goes', () => {
    // The circle starts at +z heading towards +x.
    expect(path.pose(0).heading).toBeCloseTo(Math.PI / 2, 1);
    expect(Math.abs(path.pose(path.length / 2).heading)).toBeGreaterThan(Math.PI / 2 - 0.1);
  });

  it('takes a distance behind the start round the other way', () => {
    expect(far(path.pose(-10), path.pose(path.length - 10))).toBeLessThan(0.001);
  });

  it('stays at the start for a distance that is not a number', () => {
    expect(far(path.pose(Number.NaN), path.pose(0))).toBe(0);
  });

  it('refuses fewer than three points, which cannot loop', () => {
    expect(() => new ScenePath(circle.slice(0, 2))).toThrow(RangeError);
  });
});
