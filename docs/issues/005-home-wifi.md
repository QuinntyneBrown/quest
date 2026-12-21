# 005 — Open Quest over trusted home Wi-Fi

**Status:** Completed · **Type:** Slice · **Journey:** J21 · **Effort:** 2 days

## Goal

Let the rider open the local release on a tablet over trusted HTTPS and keep riding offline.

## Requirements

- [L2-037](../specs/L2.md#l2-037-home-wi-fi) — Home Wi-Fi

## Design

- [Detailed design](../detailed-designs/platform/app-shell/README.md)

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. N/A — deployment only, no screen or component changes
- [x] 4. N/A — deployment only, no screen or component changes
- [x] 5. N/A — deployment only, no screen or component changes
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

Keep the desktop address and the current Windows network category.

The [installation guide](../deployment.md#android-tablet-on-home-wi-fi) covers Android trust and removal. The installed host passed TLS and release checks from the PC. Android trust and bike pairing require the rider. During regression testing the reconnect clock ran a second past the assertion. The test now holds time through the countdown and checks both the paused and resumed times.
