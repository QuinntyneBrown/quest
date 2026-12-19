import type { TimelineEntry } from '@quest/api';
import { Subject } from 'rxjs';
import { FakeClock } from '../clock/fake-clock';
import { SegmentCueTimer } from './segment-cue-timer';

const entry = (kind: TimelineEntry['kind'], index: number): TimelineEntry => ({
  index,
  start: index * 60,
  seconds: 60,
  kind,
  targetResistance: 20,
  lap: 1,
});

describe('SegmentCueTimer', () => {
  let clock: FakeClock;
  let segmentStarted: Subject<TimelineEntry>;
  let timer: SegmentCueTimer;
  beforeEach(() => {
    clock = new FakeClock();
    segmentStarted = new Subject<TimelineEntry>();
    timer = new SegmentCueTimer(clock, { segmentStarted });
  });

  it('shows nothing between segment changes', () => {
    expect(timer.cue()).toBeNull();
    clock.advance(10_000);
    expect(timer.cue()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('shows the segment that starts, and settles exactly 2000 ms later', () => {
    const work = entry('work', 1);
    segmentStarted.next(work);
    expect(timer.cue()).toBe(work);
    clock.advance(1999);
    expect(timer.cue()).toBe(work);
    clock.advance(1);
    expect(timer.cue()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('gives a segment that starts during a cue its own 2 seconds', () => {
    segmentStarted.next(entry('work', 1));
    clock.advance(1500);
    const recovery = entry('recovery', 2);
    segmentStarted.next(recovery);
    clock.advance(1999);
    expect(timer.cue()).toBe(recovery);
    clock.advance(1);
    expect(timer.cue()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('shows nothing more once it is disposed', () => {
    segmentStarted.next(entry('work', 1));
    timer.dispose();
    expect(timer.cue()).toBeNull();
    expect(clock.pending).toBe(0);
    segmentStarted.next(entry('recovery', 2));
    expect(timer.cue()).toBeNull();
  });
});
