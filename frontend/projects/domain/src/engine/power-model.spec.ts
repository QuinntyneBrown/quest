import { signal } from '@angular/core';
import type { BleState, Route } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { PowerMeter, estimatePower } from './power-model';
import { RideEngine } from './ride-engine';

describe('estimatePower', () => {
  it('is 0 W at 0 rpm, whatever the resistance', () => {
    // L2-012 AC1
    for (const resistance of [1, 12, 32]) expect(estimatePower(resistance, 0)).toBe(0);
  });

  it('is 0 W for a cadence below zero or one that is not a number', () => {
    expect(estimatePower(12, -5)).toBe(0);
    expect(estimatePower(12, Number.NaN)).toBe(0);
  });

  it('gives 183 W at resistance 12 and 86 rpm', () => {
    expect(estimatePower(12, 86)).toBeCloseTo(183.4, 6);
    expect(Math.round(estimatePower(12, 86))).toBe(183);
  });

  it('rises with cadence at a fixed resistance', () => {
    // L2-012 AC2
    for (const resistance of [1, 12, 32])
      for (let cadence = 1; cadence <= 140; cadence++)
        expect(estimatePower(resistance, cadence)).toBeGreaterThan(
          estimatePower(resistance, cadence - 1),
        );
  });

  it('rises with resistance at a fixed cadence', () => {
    for (const cadence of [30, 86, 120])
      for (let resistance = 2; resistance <= 32; resistance++)
        expect(estimatePower(resistance, cadence)).toBeGreaterThan(
          estimatePower(resistance - 1, cadence),
        );
  });

  it('rounds nothing: callers round for display only', () => {
    expect(Number.isInteger(estimatePower(13, 91))).toBe(false);
  });
});

describe('PowerMeter', () => {
  const route: Route = {
    id: 'test-route',
    name: 'Test route',
    description: 'A route for the tests.',
    laps: 1,
    segments: [{ kind: 'work', seconds: 60, targetResistance: 12 }],
  };
  let clock: FakeClock;
  let cadence: ReturnType<typeof signal<number>>;
  let resistance: ReturnType<typeof signal<number | null>>;
  let engine: RideEngine;
  let meter: PowerMeter;

  beforeEach(() => {
    clock = new FakeClock();
    cadence = signal(0);
    resistance = signal<number | null>(null);
    engine = new RideEngine(clock, { ble: signal<BleState>('connected') });
    meter = new PowerMeter(engine, { cadence, resistance }, { watts: estimatePower });
  });

  it('reads the power from what the bike reports, as it changes', () => {
    expect(meter.watts()).toBe(0);
    cadence.set(86);
    expect(meter.watts()).toBe(0);
    resistance.set(12);
    expect(meter.watts()).toBeCloseTo(183.4, 6);
    cadence.set(0);
    expect(meter.watts()).toBe(0);
  });

  it('adds each second of the ride to the output', () => {
    cadence.set(86);
    resistance.set(12);
    engine.start(route);
    expect(meter.outputJoules()).toBe(0);
    clock.advance(10_000);
    expect(meter.outputJoules()).toBeCloseTo(1834, 6);
    cadence.set(0);
    clock.advance(5000);
    expect(meter.outputJoules()).toBeCloseTo(1834, 6);
  });

  it('gives each second its power, for the record to store the same value', () => {
    // L2-012 AC3
    const seen: number[] = [];
    meter.second.subscribe((second) => seen.push(second.watts));
    cadence.set(86);
    resistance.set(12);
    engine.start(route);
    clock.advance(2000);
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(estimatePower(12, 86));
    expect(seen[0]).toBe(meter.watts());
  });

  it('adds nothing while the ride is paused', () => {
    cadence.set(86);
    resistance.set(12);
    engine.start(route);
    clock.advance(3000);
    engine.pause();
    clock.advance(60_000);
    expect(meter.outputJoules()).toBeCloseTo(550.2, 6);
  });

  it('starts every ride at no output', () => {
    cadence.set(86);
    resistance.set(12);
    engine.start(route);
    clock.advance(5000);
    engine.end();
    const next = new RideEngine(clock, { ble: signal<BleState>('connected') });
    const again = new PowerMeter(next, { cadence, resistance }, { watts: estimatePower });
    next.start(route);
    clock.advance(1000);
    next.end();
    expect(again.outputJoules()).toBeCloseTo(183.4, 6);
  });

  it('adds nothing more once it is disposed', () => {
    cadence.set(86);
    resistance.set(12);
    engine.start(route);
    clock.advance(1000);
    meter.dispose();
    clock.advance(5000);
    expect(meter.outputJoules()).toBeCloseTo(183.4, 6);
  });
});
