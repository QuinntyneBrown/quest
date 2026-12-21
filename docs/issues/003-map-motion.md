# 003 — Synchronise the inset with the 3D rider

**Status:** Completed · **Type:** Slice · **Journey:** J11 · **Effort:** 1 day

## Goal

Move the inset with the rider even at a very low cadence.

## Requirements

- [L2-033](../specs/L2.md#l2-033-picture-in-picture-map) and [L2-034](../specs/L2.md#l2-034-full-map)

## Design

- [Detailed design](../detailed-designs/world/ride-map/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance test red then green and npm test passed
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

The [review](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=wiXmwBFdZpgZqBiqpP19Lx), inset mocks and design system from 002 still apply. The timing changes without new controls or states.

The full verification run passed 623 unit tests and 160 Chromium behaviour tests.
