import { FRAME_BUDGET_MS, LOWEST_TIER, QUALITY_TIERS, QualityGovernor } from './quality-governor';

/** Feeds frames of one length for a time, and gives the tier at the end. */
const run = (governor: QualityGovernor, frameMs: number, forMs: number) => {
  for (let passed = 0; passed < forMs; passed += frameMs) governor.frame(frameMs);
  return governor.tier;
};

describe('QualityGovernor', () => {
  it('starts at the best quality', () => {
    expect(new QualityGovernor().tier).toBe(0);
  });

  it('holds the best quality while frames are on time', () => {
    expect(run(new QualityGovernor(), 16, 30_000)).toBe(0);
  });

  it('steps down one tier when the middle frame of two seconds is over 16.7 ms', () => {
    // L2-021 AC2
    const governor = new QualityGovernor();
    expect(run(governor, 20, 1900)).toBe(0);
    expect(run(governor, 20, 200)).toBe(1);
  });

  it('steps down a tier for each two seconds over budget, to the lowest and no further', () => {
    const governor = new QualityGovernor();
    expect(run(governor, 25, 4100)).toBe(2);
    expect(run(governor, 25, 20_000)).toBe(LOWEST_TIER);
  });

  it('goes by the middle frame, so a few slow frames among fast ones change nothing', () => {
    const governor = new QualityGovernor();
    for (let frame = 0; frame < 600; frame++) governor.frame(frame % 10 === 0 ? 60 : 12);
    expect(governor.tier).toBe(0);
  });

  it('steps up one tier after ten seconds with a quarter of the budget to spare', () => {
    // L2-021 AC2
    const governor = new QualityGovernor();
    run(governor, 25, 4100);
    expect(governor.tier).toBe(2);
    expect(run(governor, 12, 9000)).toBe(2);
    expect(run(governor, 12, 1200)).toBe(1);
    // And again after ten more
    expect(run(governor, 12, 10_100)).toBe(0);
  });

  it('does not step up while frames only just fit', () => {
    const governor = new QualityGovernor();
    run(governor, 25, 2100);
    // 15 ms is on time, but more than three quarters of the budget (12.5 ms).
    expect(FRAME_BUDGET_MS * 0.75).toBeCloseTo(12.5, 6);
    expect(run(governor, 15, 60_000)).toBe(1);
  });

  it('starts counting room again after a slow spell', () => {
    const governor = new QualityGovernor();
    run(governor, 25, 2100);
    run(governor, 12, 8100);
    // Frames that only just fit, for one window: the room counted so far is forgotten
    run(governor, 15, 2100);
    expect(run(governor, 12, 8100)).toBe(1);
    expect(run(governor, 12, 2100)).toBe(0);
  });

  it('takes no account of a frame that says nothing: none, or one after the tab was hidden', () => {
    const governor = new QualityGovernor();
    for (const ms of [0, -5, Number.NaN, 5000, 60_000]) governor.frame(ms);
    expect(governor.tier).toBe(0);
    expect(run(governor, 16, 5000)).toBe(0);
  });
});

describe('QUALITY_TIERS', () => {
  it('has a setting for every tier, each no dearer than the one before', () => {
    expect(QUALITY_TIERS).toHaveLength(LOWEST_TIER + 1);
    for (let tier = 1; tier < QUALITY_TIERS.length; tier++) {
      expect(QUALITY_TIERS[tier].pixelRatio).toBeLessThan(QUALITY_TIERS[tier - 1].pixelRatio);
      expect(QUALITY_TIERS[tier].distance).toBeLessThanOrEqual(QUALITY_TIERS[tier - 1].distance);
    }
  });
});
it('keeps all detail on a 60 Hz display reporting tenths of a millisecond', () => {
  const governor = new QualityGovernor();
  for (let i = 0; i < 600; i++) governor.frame(i % 3 === 0 ? 16.6 : 16.7);
  expect(governor.tier).toBe(0);
});
