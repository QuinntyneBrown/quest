# 0003. Initial bundle budget

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

The scaffold set the initial budget in `angular.json` to 250 kB (warning) and 280 kB (error),
raw, when the app had no routes. It was moved to 265 kB in ADR 0002 and to 275 kB in the riders
slice (#29), each time by just enough. The Add a rider slice (#30) then failed the 280 kB error
by 2 kB.

Measuring `main` with `ng build --stats-json` shows why a budget that close cannot hold:

- Of 282 kB, about 263 kB is Angular itself: the core, the router and RxJS. Quest's own
  first-screen code (the shell, the header, the rider store and the database) is about 19 kB.
- The framework is one unit in `main`. A lazy page that uses more of it grows `main`, however
  lazy the page is: the CDK Dialog, loaded only when Add a rider is pressed, added 9 kB of core
  and RxJS to `main`; `resource()` on a lazy page added 8 kB before it was removed.

So the number moves with how much of the framework the whole app uses, not only with what the
first screen loads. AGENTS.md asks for tight budgets and a reason for raising one.

## Decision

- The initial budget is **300 kB (warning) and 320 kB (error)**, raw. The measured total is
  283 kB raw, 75 kB transferred.
- The budget is a tripwire for the framework's share as well as for Quest's own code. What
  keeps the first screen small is still the rule, not the number: every route lazy, heavy
  libraries and dialogs imported dynamically, entry points per concern (ADR 0002).
- A change that moves the initial total by more than a few kB says in its pull request what
  moved it, from `--stats-json`, whether or not it crosses the warning.
- Before raising this budget again, look for the framework feature that a lazy page pulled in
  and for a cheaper way to do the same thing, as with `resource()`.

## Consequences

- The build stops failing on growth that no rider would notice, and the warning still comes
  before the error with room to act.
- About 17 kB of headroom remains under the warning. Three.js, video and charts never count
  against it: they are imported dynamically.
- The transfer size, which is what a rider on a slow link waits for, is recorded in the pull
  request beside the raw size.
