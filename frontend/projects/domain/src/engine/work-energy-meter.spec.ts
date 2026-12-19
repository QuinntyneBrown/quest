import { WorkEnergyMeter } from './work-energy-meter';

describe('WorkEnergyMeter', () => {
  it('starts at nothing', () => {
    expect(new WorkEnergyMeter().kj).toBe(0);
  });

  it('sums the power of work seconds alone: 600 at 300 W and 900 others at 150 W is 180 kJ', () => {
    // L2-015 AC1
    const meter = new WorkEnergyMeter();
    for (let second = 0; second < 300; second++) meter.add('warm-up', 150);
    for (let second = 0; second < 600; second++) meter.add('work', 300);
    for (let second = 0; second < 300; second++) meter.add('recovery', 150);
    for (let second = 0; second < 300; second++) meter.add('cool-down', 150);
    expect(meter.kj).toBeCloseTo(180, 9);
  });

  it('adds nothing for a warm-up, a recovery or a cool-down', () => {
    const meter = new WorkEnergyMeter();
    meter.add('warm-up', 500);
    meter.add('recovery', 500);
    meter.add('cool-down', 500);
    expect(meter.kj).toBe(0);
  });

  it('is at nothing again once it is reset', () => {
    const meter = new WorkEnergyMeter();
    meter.add('work', 250);
    expect(meter.kj).toBeCloseTo(0.25, 9);
    meter.reset();
    expect(meter.kj).toBe(0);
  });
});
