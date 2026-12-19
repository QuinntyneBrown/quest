import { kneeAt } from './leg-pose';

const far = (a: { y: number; z: number }, b: { y: number; z: number }) =>
  Math.hypot(a.y - b.y, a.z - b.z);
const hip = { y: 1, z: 0 };

describe('kneeAt', () => {
  it('keeps the thigh and the shin their lengths', () => {
    for (const foot of [
      { y: 0.3, z: 0.1 },
      { y: 0.5, z: 0.25 },
      { y: 0.2, z: -0.1 },
    ]) {
      const knee = kneeAt(hip, foot, 0.45, 0.45);
      expect(far(hip, knee)).toBeCloseTo(0.45, 9);
      expect(far(knee, foot)).toBeCloseTo(0.45, 9);
    }
  });

  it('bends the knee forward, never back', () => {
    for (const foot of [
      { y: 0.25, z: 0 },
      { y: 0.5, z: 0.2 },
      { y: 0.4, z: -0.15 },
    ]) {
      const knee = kneeAt(hip, foot, 0.45, 0.45);
      // Forward of the straight line from the hip to the foot.
      const onLine = hip.z + ((foot.z - hip.z) * (knee.y - hip.y)) / (foot.y - hip.y);
      expect(knee.z).toBeGreaterThan(onLine);
    }
  });

  it('lifts the knee as the foot comes up', () => {
    const down = kneeAt(hip, { y: 0.15, z: 0 }, 0.45, 0.45);
    const up = kneeAt(hip, { y: 0.45, z: 0 }, 0.45, 0.45);
    expect(up.y).toBeGreaterThan(down.y);
  });

  it('straightens the leg towards a foot it cannot reach', () => {
    const knee = kneeAt(hip, { y: -1, z: 0 }, 0.45, 0.45);
    expect(knee.y).toBeCloseTo(0.55, 9);
    expect(knee.z).toBeCloseTo(0, 9);
  });

  it('gives a knee for a foot at the hip', () => {
    expect(kneeAt(hip, hip, 0.45, 0.45)).toEqual({ y: 1, z: 0.45 });
  });
});
