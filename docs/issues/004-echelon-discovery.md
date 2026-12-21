# 004 — Find Echelon bikes by advertised name

**Status:** Completed · **Type:** Slice · **Journey:** J03 · **Effort:** 1 day

## Goal

Let the rider select a supported ECH bike even when it omits the control service from its advertisements.

## Requirements

- [L2-001](../specs/L2.md#l2-001-connect-to-the-bike) — AC5

## Design

- [Detailed design](../detailed-designs/bike-link/connect-bike/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. N/A — native picker filter only, no screen change.
- [x] 4. N/A — native picker filter only, no screen change.
- [x] 5. N/A — native picker filter only, no screen change.
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Ride One accepts the ECH prefix and requests access to the control service separately. The EX-3 advertises a sibling UUID. Quest uses the Echelon protocol only.

See [ADR 0010](../adr/0010-echelon-discovery.md).
