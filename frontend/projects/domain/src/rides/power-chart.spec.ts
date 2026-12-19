import type { RideSample, SegmentKind } from '@quest/api';
import { CHART_WIDTH, chartAxis, powerChart } from './power-chart';

const run = (
  kind: SegmentKind,
  segment: number,
  seconds: number,
  watts: number,
  from: number,
): RideSample[] =>
  Array.from({ length: seconds }, (_, index) => ({
    t: from + index + 1,
    lap: 0,
    segment,
    kind,
    cadence: 80,
    resistance: 10,
    targetResistance: 10,
    watts,
  }));
/** 30 s warm-up at 100 W, 20 s work at 300 W, 10 s recovery at 120 W, 20 s work at 280 W, 20 s cool-down at 90 W. */
const ride = [
  ...run('warm-up', 0, 30, 100, 0),
  ...run('work', 1, 20, 300, 30),
  ...run('recovery', 2, 10, 120, 50),
  ...run('work', 3, 20, 280, 60),
  ...run('cool-down', 4, 20, 90, 80),
];

describe('powerChart', () => {
  it('draws one band for each segment ridden, in order and to scale', () => {
    const { bands } = powerChart(ride, 100);
    expect(bands.map((band) => band.kind)).toEqual([
      'warm-up',
      'work',
      'recovery',
      'work',
      'cool-down',
    ]);
    expect(bands.map((band) => band.x)).toEqual([0, 180, 300, 360, 480]);
    expect(bands.map((band) => band.width)).toEqual([180, 120, 60, 120, 120]);
  });

  it('keeps two segments of one kind apart when they follow each other', () => {
    const { bands } = powerChart(
      [...run('work', 1, 10, 300, 0), ...run('work', 2, 10, 250, 10)],
      20,
    );
    expect(bands).toHaveLength(2);
  });

  it('stops a ride ended early part of the way along the route', () => {
    const { bands, line } = powerChart(ride.slice(0, 50), 100);
    expect(bands.at(-1)).toEqual({ kind: 'work', x: 180, width: 120 });
    const lastX = Number(line.split(' L').at(-1)?.split(',')[0]);
    expect(lastX).toBe(CHART_WIDTH / 2);
  });

  it('draws the line from the start, higher for more power, never over the top', () => {
    const { line } = powerChart(ride, 100);
    expect(line.startsWith('M0,')).toBe(true);
    const ys = line
      .replace('M', '')
      .split(' L')
      .map((point) => Number(point.split(',')[1]));
    expect(Math.min(...ys)).toBe(16);
    expect(Math.max(...ys)).toBeLessThanOrEqual(160);
    // 300 W is the peak: drawn higher (a smaller y) than 100 W.
    expect(ys[35]).toBeLessThan(ys[10]);
  });

  it('draws an hour’s ride with no more points than a short one', () => {
    const hour = run('work', 0, 3600, 200, 0);
    const points = powerChart(hour, 3600).line.split(' L').length - 1;
    expect(points).toBeLessThanOrEqual(240);
    expect(points).toBeGreaterThan(200);
  });

  it('says the chart in words: the average power in each kind of segment', () => {
    expect(powerChart(ride, 100).label).toBe(
      'Power across the ride: about 100 W in the warm-up, about 290 W in Work segments, about 120 W in recoveries, about 90 W in the cool-down.',
    );
    expect(powerChart(ride.slice(0, 40), 100).label).toBe(
      'Power across the ride: about 100 W in the warm-up, about 300 W in Work segments.',
    );
  });

  it('draws nothing, and says so, for a ride with no samples', () => {
    expect(powerChart([], 100)).toEqual({
      bands: [],
      line: '',
      label: 'Power across the ride: no power was recorded.',
    });
  });
});

describe('chartAxis', () => {
  it('marks the start, the thirds and the end', () => {
    expect(chartAxis(1800)).toEqual([0, 600, 1200, 1800]);
    expect(chartAxis(1500)).toEqual([0, 500, 1000, 1500]);
  });
});
