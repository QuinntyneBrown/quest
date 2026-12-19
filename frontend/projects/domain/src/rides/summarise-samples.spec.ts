import type { RideSample, SegmentKind } from '@quest/api';
import { summariseSamples } from './summarise-samples';

const sample = (
  t: number,
  kind: SegmentKind,
  lap: number,
  segment: number,
  watts = 100,
  cadence = 80,
): RideSample => ({ t, lap, segment, kind, cadence, resistance: 12, targetResistance: 12, watts });

describe('summariseSamples', () => {
  it('gives a ride with no samples a summary of nothing, ended early', () => {
    expect(summariseSamples([])).toEqual({
      duration: 0,
      lapsFinished: 0,
      averagePower: 0,
      maxPower: 0,
      averageCadence: 0,
      maxCadence: 0,
      outputKj: 0,
      workEnergyKj: 0,
      endedEarly: true,
      intensity: [],
    });
  });

  it('sums the ride up from its samples', () => {
    const summary = summariseSamples([
      sample(1, 'warm-up', 0, 0, 100, 80),
      sample(2, 'work', 1, 1, 300, 90),
      sample(3, 'work', 1, 1, 200, 100),
    ]);
    expect(summary).toMatchObject({
      duration: 3,
      averagePower: 200,
      maxPower: 300,
      averageCadence: 90,
      maxCadence: 100,
      endedEarly: true,
    });
    expect(summary.outputKj).toBeCloseTo(0.6, 9);
    expect(summary.workEnergyKj).toBeCloseTo(0.5, 9);
  });

  it('takes the duration from the last second ridden, even if a second was not kept', () => {
    expect(summariseSamples([sample(1, 'work', 1, 0), sample(3, 'work', 1, 0)]).duration).toBe(3);
  });

  it('counts a lap as finished once the ride has gone on past it', () => {
    const warmUp = sample(1, 'warm-up', 0, 0);
    const lapOne = [sample(2, 'work', 1, 1), sample(3, 'recovery', 1, 2)];
    const lapTwo = [sample(4, 'work', 2, 3), sample(5, 'recovery', 2, 4)];
    const coolDown = sample(6, 'cool-down', 0, 5);
    expect(summariseSamples([warmUp, ...lapOne]).lapsFinished).toBe(0);
    expect(summariseSamples([warmUp, ...lapOne, lapTwo[0]]).lapsFinished).toBe(1);
    expect(summariseSamples([warmUp, ...lapOne, ...lapTwo]).lapsFinished).toBe(1);
    expect(summariseSamples([warmUp, ...lapOne, ...lapTwo, coolDown]).lapsFinished).toBe(2);
  });
});
