import { signal } from '@angular/core';
import type { BleState, Route } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { RideEngine } from './ride-engine';
import { RiderMotion } from './rider-motion';

const route = (seconds: number): Route => ({
  id: 'test-route',
  name: 'Test route',
  description: 'A route for the tests.',
  laps: 1,
  segments: [{ kind: 'work', seconds, targetResistance: 10 }],
});

describe('RiderMotion', () => {
  let clock: FakeClock;
  let engine: RideEngine;
  let cadence: ReturnType<typeof signal<number>>;
  let motion: RiderMotion;

  beforeEach(() => {
    clock = new FakeClock(0);
    engine = new RideEngine(clock, { ble: signal<BleState>('connected') });
    cadence = signal(60);
    motion = new RiderMotion(engine, { cadence }, clock);
  });

  it('has moved nowhere before a ride, or at its start', () => {
    expect(motion.metres()).toBe(0);
    engine.start(route(60));
    expect(motion.metres()).toBe(0);
    expect(motion.now()).toBe(0);
  });

  it('moves each second by the speed of the cadence', () => {
    engine.start(route(60));
    clock.advance(10_000);
    expect(motion.metres()).toBe(60);
  });

  it('moves faster when the rider pedals faster', () => {
    // L2-008 AC2
    engine.start(route(60));
    clock.advance(5000);
    cadence.set(120);
    clock.advance(5000);
    expect(motion.metres()).toBe(30 + 60);
  });

  it('stops when the rider stops pedalling, and goes on when they start again', () => {
    // L2-008 AC2
    engine.start(route(60));
    clock.advance(5000);
    cadence.set(0);
    clock.advance(20_000);
    expect(motion.metres()).toBe(30);
    expect(motion.now()).toBe(30);
    cadence.set(60);
    clock.advance(1000);
    expect(motion.metres()).toBe(36);
  });

  it('does not move while the ride is paused', () => {
    engine.start(route(60));
    clock.advance(5000);
    engine.pause();
    clock.advance(60_000);
    expect(motion.metres()).toBe(30);
    expect(motion.now()).toBe(30);
    engine.resume();
    clock.advance(1000);
    expect(motion.metres()).toBe(36);
  });

  it('keeps moving for a ride of an hour, with no end to come to', () => {
    // L2-008 AC1
    cadence.set(90);
    engine.start(route(3600));
    let last = 0;
    for (let minute = 0; minute < 60; minute++) {
      clock.advance(60_000);
      expect(motion.metres()).toBeGreaterThan(last);
      last = motion.metres();
    }
    expect(last).toBe(32_400);
  });

  it('carries on between two seconds at the last second’s speed, for a second at most', () => {
    engine.start(route(60));
    clock.advance(1000);
    expect(motion.now()).toBe(6);
    clock.advance(500);
    expect(motion.now()).toBeCloseTo(9, 9);
    // Never past where the next second will put it
    clock.advance(499);
    expect(motion.now()).toBeLessThan(12);
  });

  it('starts from nothing again for the next ride', () => {
    engine.start(route(5));
    clock.advance(5000);
    expect(motion.metres()).toBe(30);
    const next = new RideEngine(clock, { ble: signal<BleState>('connected') });
    const again = new RiderMotion(next, { cadence }, clock);
    next.start(route(5));
    expect(again.metres()).toBe(0);
  });

  it('follows nothing once it is disposed', () => {
    engine.start(route(60));
    clock.advance(2000);
    motion.dispose();
    clock.advance(5000);
    expect(motion.metres()).toBe(12);
  });
});
