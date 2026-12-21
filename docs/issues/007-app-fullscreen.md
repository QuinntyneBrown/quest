# 007 — Offer fullscreen throughout Quest

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Enter fullscreen before choosing a rider and stay there through setup, riding and review.

## Requirements

- [L2-038](../specs/L2.md#l2-038-fullscreen) — Fullscreen

## Design

- [Quest fullscreen controls](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=p6fjkpxY3Cd53Zt4PpQ35k) show shared states. Retain Quest navigation labels and existing page content. The selector is for design review.
- [App shell](../detailed-designs/platform/app-shell/README.md)
- [Ride screen](../detailed-designs/ride/ride-screen/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Foundation extends [006](006-riding-on-tablet.md). “Fullscreen should be always available, to go fullscreen mode. App shell somewhere”

All eight steps apply. The header, cockpit and dialogs share the browser display state. The wake lock still ends with the ride. Local verification passed formatting, lint, build, 623 unit tests and 172 Chromium tests.
