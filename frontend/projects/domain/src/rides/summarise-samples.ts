import type { RideSample, RideSummary } from '@quest/api';

/**
 * Sums a ride up from the samples the device kept, for a ride that was cut short before it
 * could be closed: by a reload, a closed tab or a flat battery. Such a ride is ended early. Its
 * changes of intensity were held in memory and are gone; the targets they led to are in the
 * samples.
 */
export function summariseSamples(samples: readonly RideSample[]): RideSummary {
  const count = samples.length;
  const sum = (value: (sample: RideSample) => number) =>
    samples.reduce((total, sample) => total + value(sample), 0);
  const most = (value: (sample: RideSample) => number) =>
    samples.reduce((highest, sample) => Math.max(highest, value(sample)), 0);
  const watts = sum((sample) => sample.watts);
  const furthest = most((sample) => sample.segment);
  // A lap is finished once the ride has gone on to a segment after the lap's last.
  const lastSegmentOfLap = new Map<number, number>();
  for (const sample of samples)
    if (sample.lap > 0)
      lastSegmentOfLap.set(
        sample.lap,
        Math.max(lastSegmentOfLap.get(sample.lap) ?? 0, sample.segment),
      );
  return {
    duration: most((sample) => sample.t),
    lapsFinished: [...lastSegmentOfLap.values()].filter((last) => last < furthest).length,
    averagePower: count ? watts / count : 0,
    maxPower: most((sample) => sample.watts),
    averageCadence: count ? sum((sample) => sample.cadence) / count : 0,
    maxCadence: most((sample) => sample.cadence),
    outputKj: watts / 1000,
    workEnergyKj: sum((sample) => (sample.kind === 'work' ? sample.watts : 0)) / 1000,
    endedEarly: true,
    intensity: [],
  };
}
