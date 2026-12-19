# 0004. Power model

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

The bike reports cadence and resistance but not power. L2-012 asks for one power model, fixed in
the detailed design and used everywhere a watt is shown or summed: the ride screen, the record
and the personal best must give the same value for the same cadence and resistance. The live
race against the best and the work energy depend on it, so a change of model changes every
number a rider has seen.

Quest's ride study (`docs/mocks/ride/src/ride.js`) used a model fitted to how the bike feels. No
measurement of the bike against a power meter exists yet.

## Decision

Quest estimates power in watts as

`P(r, c) = (22 + 13.45 × r) × (c / 86)^1.6`, and `P = 0` when `c ≤ 0`

where `r` is the resistance the bike reports and `c` the cadence in rpm. At resistance 12 and
86 rpm it gives 183 W.

- It is one pure function, `estimatePower` in `@quest/domain/engine`, bound to the `POWER_MODEL`
  token of `@quest/api`. Nothing else computes a watt.
- `r` is the reported resistance, not the target, so power follows what the rider pedals
  against while the bike settles.
- The function rounds nothing. Callers round for display only; the record and every sum use the
  unrounded value.
- `PowerMeter` reads the model for the ride screen and gives each second its power, which the
  record stores and the work energy sums, so the three cannot differ.

## Consequences

- The numbers are consistent with each other and with every earlier ride on the device, which
  is what racing your best needs. They are not calibrated: the coefficients are fitted, not
  measured, and may be some way from a power meter's reading. The app should not present them
  as measured power.
- A calibration against a power meter would change the coefficients. Rides recorded before it
  would then have been scored by another model; a new ADR must say what happens to them
  (rescoring from the stored cadence and resistance is possible, since each sample keeps both).
- Power rises with cadence at a fixed resistance and with resistance at a fixed cadence
  (L2-012 AC2), and is 0 at 0 rpm (AC1); unit tests sweep both.
