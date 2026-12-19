import { type TrendRide, workTrend } from './work-trend';

const ride = (day: string, workEnergyKj: number, more: Partial<TrendRide> = {}): TrendRide => ({
  day,
  workEnergyKj,
  endedEarly: false,
  best: false,
  ...more,
});
const rides = [
  ride('8 Apr', 164),
  ride('15 Apr', 173),
  ride('3 May', 182, { best: true }),
  ride('10 May', 96.3, { endedEarly: true }),
  ride('13 May', 173),
];

describe('workTrend', () => {
  it('spaces the rides evenly from side to side, in the order given', () => {
    expect(workTrend(rides).dots.map((dot) => dot.x)).toEqual([12, 86, 160, 234, 308]);
  });

  it('scales the rides that count: the most at the top of the band, the least at the bottom', () => {
    const { dots } = workTrend(rides);
    expect(dots[2].y).toBe(30);
    expect(dots[0].y).toBe(66);
    expect(dots[1].y).toBe(48);
    expect(dots[4].y).toBe(48);
  });

  it('puts a ride that ended early on the floor, off the scale and off the line', () => {
    const { dots, line } = workTrend(rides);
    expect(dots[3]).toEqual({ x: 234, y: 88, kind: 'early' });
    expect(line).toBe('12,66 86,48 160,30 308,48');
  });

  it('marks the best, and labels it above its dot', () => {
    const { dots, label } = workTrend(rides);
    expect(dots.map((dot) => dot.kind)).toEqual(['ride', 'ride', 'best', 'early', 'ride']);
    expect(label).toEqual({ x: 160, y: 18 });
  });

  it('says every ride in words, oldest to newest, with the best and the early end named', () => {
    expect(workTrend(rides).words).toBe(
      'Work energy by ride, oldest to newest: 8 Apr 164.0 kJ, 15 Apr 173.0 kJ, 3 May 182.0 kJ best, 10 May 96.3 kJ ended early, 13 May 173.0 kJ',
    );
  });

  it('draws one ride in the middle, with no line', () => {
    const one = workTrend([ride('3 May', 182, { best: true })]);
    expect(one.dots).toEqual([{ x: 160, y: 48, kind: 'best' }]);
    expect(one.line).toBe('');
  });

  it('draws rides of the same work energy level, in the middle of the band', () => {
    const level = workTrend([ride('1 May', 170, { best: true }), ride('2 May', 170)]);
    expect(level.dots.map((dot) => dot.y)).toEqual([48, 48]);
    expect(level.line).toBe('12,48 308,48');
  });

  it('has no best and no line when every ride ended early', () => {
    const early = workTrend([
      ride('1 May', 90, { endedEarly: true }),
      ride('2 May', 95, { endedEarly: true }),
    ]);
    expect(early.label).toBeNull();
    expect(early.line).toBe('');
    expect(early.dots.map((dot) => dot.y)).toEqual([88, 88]);
  });
});
