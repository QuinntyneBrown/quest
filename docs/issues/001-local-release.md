# 001 — Deploy versioned Quest builds locally

**Status:** Completed · **Type:** Slice · **Journey:** J21 · **Effort:** 3 days

## Goal

Open Quest at https://quest.local after Windows starts and see the running version on Routes. Each completed issue publishes the new build without interrupting an active ride.

## Requirements

- [L2-035](../specs/L2.md#l2-035-offline-startup) and [L2-036](../specs/L2.md#l2-036-local-releases)

## Design

- [Detailed design](../detailed-designs/platform/app-shell/README.md)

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

Local delivery covers the host and deployment steps for this machine. Azure remains optional.

[Quest Home](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=ptx9NkX3T7MkRTHLBPkq8y) shows the footer. Keep existing card layouts in each mock.

The regression run exposed a software rendering timeout while waiting for the 30-frame counter. Use the lifecycle test’s phone viewport for that motion check and keep every assertion.
