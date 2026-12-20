# Quest release checklist

A person runs this checklist on the release candidate. Record commit, browser version,
device, date and evidence for each check. Leave failed or unrun items open.

## Before publishing

- [ ] From frontend run `node tools/verify/verify.mjs`. Confirm all checks, builds,
      unit tests and Chromium behaviour tests pass. Check the initial bundle against
      the 300 kB warning and 320 kB limit.
- [ ] Set QUEST_SWEEPS=1 and run `npx playwright test sweeps --workers=1`.
      Inspect touch targets, clipping, focus, keyboard order, contrast and screen reader
      announcements. Review each state against docs/mocks including large text,
      light and dark themes, the player, both map sizes and reduced motion.
      Inspect the retained heap across the six rides. Unset QUEST_SWEEPS.
- [ ] On a GPU-equipped machine set QUEST_PERF=1 and QUEST_PERF_SCENERY=all.
      Run `npx playwright test perf --headed --workers=1`. For each five-minute
      ride check median frame time at most 16.7 ms and 99% at most 33 ms.
      Unset both variables. Also ride for an hour on the intended device.
- [ ] Confirm the map design in [Quest](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=wiXmwBFdZpgZqBiqpP19Lx).
      Verify the [host settings](deployment.md) and commit deployed.

## Human-only smoke test on a tablet and an Echelon bike

- [ ] Open the HTTPS site in Chrome or Edge. Add a test rider and connect the intended
      bike in ride setup. Check the reported resistance range.
- [ ] Start a short route. Check cadence, target resistance and reported resistance.
      Confirm a work change and recovery, pause, resume and intensity adjustment.
- [ ] Drop the Bluetooth connection. Confirm the clock stops, reconnect and resume.
      End early, check the bike returns to minimum resistance and inspect history.
      Finish a route normally, then check the best and the live comparison on a repeat.
- [ ] Import a public YouTube playlist. Check titles, order, autoplay or manual play,
      skip, mute, move, hide, replay and release. Verify no rider or ride data leaves
      the device. Check a second rider has separate records.
- [ ] Install the app after its initial cache completes. Disconnect the network,
      reopen it and finish a ride with the map and scenery. Verify the offline video
      notice, summary and history survive a restart. Reconnect before leaving.
