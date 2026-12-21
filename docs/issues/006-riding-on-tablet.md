# 006 — Fit the ride screen to a tablet, with fullscreen and disconnect

**Status:** Open · **Type:** Slice · **Journey:** J07 · **Effort:** 3 days

## Goal

On a tablet mounted on the bike, the ride screen shows every card and control whole, without
overlap, inside the browser's real visible area. The rider can put Quest in fullscreen and can
disconnect from the bike.

## Requirements

- [L2-026](../specs/L2.md#l2-026-form-factors) — Form factors
- [L2-011](../specs/L2.md#l2-011-start-pause-and-end-a-ride) — Start, pause and end a ride
- To be added (L2-NNN) — Fullscreen
- To be added (L2-NNN) — Disconnect from the bike

## Design

- [Ride screen](../detailed-designs/ride/ride-screen/README.md), to be updated
- [Connect the bike](../detailed-designs/bike-link/connect-bike/README.md), to be updated for disconnect

## Definition of done

See [the definition of done](../definition-of-done.md). Mark steps that don't apply as N/A, with the reason.

- [ ] 1. L1/L2 requirements added or updated
- [ ] 2. Journeys updated at start
- [ ] 3. Magic Patterns design confirmed (UI)
- [ ] 4. HTML mocks match the design (UI)
- [ ] 5. Design system updated (UI)
- [ ] 6. Detailed design written
- [ ] 7. Acceptance tests written and failing, then passing; `npm test` green
- [ ] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

The rider's words: "UI must display properly on a tablet. Also, it shall have fullscreen
option, and disconnect from bike option."

![The ride screen on the rider's tablet, mounted on the bike](images/006-riding-on-tablet.jpg)

Seen in the screenshot (Tabata Ladder 20, Chrome on an Android tablet in landscape, over home
Wi-Fi):

- Chrome's tab strip, address bar and the system bars take a large part of the height, so the
  page has far less than the 834 px the mocks are drawn for.
- The segment card is cut off at the top: the edge of the card above "3:09 left in segment" is
  out of view.
- The left-hand cards (segment, work energy, target resistance) cover about half the scene's
  width; the scene and rider are squeezed to the right.
- The map inset sits against the bottom of the target resistance card and is cut off by the
  bottom edge.
- The intensity rail runs from the top to the bottom edge; its lower control is close to the
  edge, and whether its upper control fits is not clear.

Fullscreen should use the Fullscreen API on a rider gesture, show a clear way back out, and
keep working with the screen lock that keeps the display on during a ride. Disconnect should
release the Bluetooth link from the app (not only from the browser's site settings); during a
ride it must ask first and keep the ride as recorded so far, as ending early does. Check how
Telo Ride 1 handles both before designing.
