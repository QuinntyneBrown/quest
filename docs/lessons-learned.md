# Lessons learned

Before a slice of [`detailed-journeys.md`](detailed-journeys.md), read this file and apply the
lessons that fit. When the slice finishes, before it merges, add its entry: what slowed it, new
lessons, and how each earlier lesson it applied worked (`AGENTS.md`).

Telo Ride 1's lessons, from building the same kind of app on the same
stack, are in `docs/lessons-learned.md` of
[QuinntyneBrown/ride-one](https://github.com/QuinntyneBrown/ride-one); read them before a slice
that solves a problem Telo Ride 1 solved.

## #21

Angular rejected empty library test targets. Discover suites before invoking the CLI so each library joins verification with its first test. The existing lockfile gate let us enable all three CI jobs without duplicating the workflow. There were no earlier Quest lessons.

## #22

The running app handled the exception probe before Playwright could observe a page error. Use a blank document for that probe and the built app for the network and picker cases. The #21 suite discovery kept the three empty libraries out of the unit run.

## #23

The inverse toast surface exposed seven icon contrasts missed by the starter pairs. Check icons against the actual surface and sample all ten intensity fills. Keeping mock CSS entry points preserved relative links. The #21 and #22 harness needed no changes for the documentation.
