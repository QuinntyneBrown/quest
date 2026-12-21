## Purpose

> Quest is a riding app in the line of Telo Ride and Telo Ride 1. It pairs with a smart bike at
> home over Bluetooth and sets the bike's resistance while the rider pedals. What sets it apart is
> its craft: Quest is to be the most beautiful, state-of-the-art app of the three.

**Direction.** Quest uses the same tech stack, skills and workflow as Telo Ride 1
(`QuinntyneBrown/ride-one`), which this repository's rules, skills and folder structure are
copied from. Its code is not: Quest is built new, slice by slice.

Quest's screens, rides and scope are **not decided yet**. Nothing below names a screen, a class
or a course, because none has been drawn. The order of work is:

1. The mission, Quest's single L0 requirement, in `docs/specs/L0.md`, quoted below. Everything
   points back to it.
2. The requirements (`docs/specs/L1.md`, `docs/specs/L2.md`) and the journeys
   (`docs/journeys.md`).
3. The mocks (`docs/mocks/`) and the design system extracted from them.
4. The detailed designs, then the code.

**Mission (L0-001):**

> Quest lets a rider at home ride their smart bike through hand-built interval routes in beautiful
> scenery, setting the bike's resistance as they pedal and showing live whether they are beating
> their best, with every ride finishing on the device without a network.

Before adding or changing anything, ask how it serves the mission; if it does not, do not build
it, and if a request works against it, say so.

## Beautiful and state of the art

This is Quest's reason to exist beside Telo Ride and Telo Ride 1, so it is a requirement, not a
finish applied at the end.

- **Design first, and to a higher bar.** Every screen and state is drawn in `docs/mocks/` before
  it is built, with its own visual direction: typography, colour, motion and layout chosen for
  Quest, not carried over from Telo Ride. Use the `writing-html-mocks` and
  `extracting-design-systems` skills. A screen that looks like a template is not done.
- **Use the current platform.** Prefer what the platform now offers over a library or a
  hand-rolled equivalent, where Chrome and Edge support it: view transitions, container queries,
  `@starting-style`, scroll-driven animation, `color-mix()` and wide-gamut colour, the Popover
  API and anchor positioning, WebGPU with TSL for anything drawn in 3D.
- **Motion with a purpose.** Motion explains a change of state or place; it is never
  decoration that delays the rider. All of it respects `prefers-reduced-motion`.
- **Beauty never costs the ride.** Nothing here outranks *Lazy loading and memory* or
  *Low-power rendering* below: the picture is scaled to the device, and it stays as smooth at
  the end of a ride as at the start.
- **Accessible.** WCAG 2.2 AA is the floor; a beautiful screen that cannot be used by touch,
  keyboard and screen reader is not done.

## Design

The mocks in `docs/mocks/` are the design and the source of truth: every screen in every state,
with `docs/mocks/manifest.json` listing them. `docs/specs/`, the ADRs, `docs/detailed-designs/`
and the code follow the mocks. When a mock changes, the requirement, the ADR it touches and the
detailed design are brought in line with it in that order, before any code.

- **Wordmark:** a lime rounded square holding an ink slash-and-stroke mark, beside "Quest" in
  heavy italic Inter, as the mocks draw it (`.wordmark`; `qs-wordmark` in `@quest/components`).
  It appears in the header of every screen and links to the routes.
- **Form factors:** an 11" tablet in landscape (1194 × 834) and desktop (1024 px wide and up)
  beside the bike, and phone and tablet in portrait. Each mock is drawn for all of them.

Before a screen is built or changed, its states are drawn in `docs/mocks/`. The numbers in a
mock are its cast, not rules.

## Carried over from Telo Ride 1

This repository began from Telo Ride 1's skills, agent files, community files and folder
structure, adapted for Quest. No product code, mock, requirement, ADR or detailed design was
carried over, apart from the Echelon protocol reference in `docs/protocol/`.

- Telo Ride 1 (`QuinntyneBrown/ride-one`) and Telo Ride (`QuinntyneBrown/ride`) are references
  for how a problem was solved before: the Bluetooth link, the protocol, the engine, the
  simulated bike, the test fixtures, the course renderer. Read them, and their
  `docs/lessons-learned.md`, before solving the same problem again.
- Code taken from either is brought in by a slice that needs it, with its requirement, design,
  mock and tests, and is held to Quest's rules. It is never copied in bulk.
- An ADR of theirs does not bind Quest. A decision Quest takes over gets its own ADR here.

## Where things are

- **The frontend is the product.** `frontend/` is an Angular workspace and holds the
  implementation: Web Bluetooth connectivity, the protocol, the workout engine, sessions and
  every screen. It runs in Chrome or Edge; a ride finishes on the device without a network.
- **There is no backend.** Quest starts as static files, as Telo Ride 1 is: what the rider
  needs ships with the app and the rider's record stays on the device. Adding a backend needs
  an ADR.
- Before building a feature, read its requirement (`docs/specs/`, `docs/journeys.md`), its
  detailed design (`docs/detailed-designs/`) and its mocks (`docs/mocks/`, the source of truth
  for the UI; `docs/design-system/` is extracted from them).
- Read the relevant ADRs in `docs/adr/` before changing the areas they cover.
- Where a rule below names something that does not exist yet (a project, a command, a fixture,
  a helper, a folder), the first change that needs it adds it. The Angular workspace itself is
  the first of these: scaffold it with the `angular-new-app` skill.
- Run npm commands from `frontend/`. `npm start` serves the app; `?simulate` connects to a
  simulated bike. `node tools/verify/verify.mjs` runs every CI check and the unit tests
  locally; run it before pushing.

Use the words the specs use in code, docs and UI; no synonyms. The bike's reported level is
"resistance", the requested one "target resistance"; the Bluetooth link state is `ble`. A
ride's result is its "output" in kJ. The names of Quest's screens and of everything else it
shows are fixed by the specs and the mocks when they are written, and are added here then.

## Issue tracking

Track work in [docs/issues/](docs/issues/README.md). Create each issue from
[TEMPLATE.md](docs/issues/TEMPLATE.md) and browse the backlog with `npm run issues` from
`frontend/`. Do not use GitHub Issues.

## Prefer best practice

Choose the platform's established best practice (Angular, Playwright, WCAG) over the
expedient way. A departure needs an ADR giving its reason. If a rule here or in an ADR conflicts
with best practice, say so and propose the correction; do not work around it silently.

## Frontend

A multi-project workspace under `frontend/projects/`. The baseline is three libraries, `api`
(contracts, types and injection tokens), `domain`
(the bike and its rules: `protocol/`, `bluetooth/`, `engine/`, `storage/`, `clock/`) and
`components` (presentation), and one application, `quest`. `api` is imported as `@quest/api`.
`domain` and `components` have no root entry point: each is imported by concern, as
`@quest/domain/<concern>` (`@quest/domain/bluetooth`) and `@quest/components/<block>`
(`@quest/components/btn`), through the `index.ts` of that folder and no deeper (ADR 0002);
`@quest/domain/bluetooth/support` is the one nested entry point. One
barrel for a whole library would pull a lazy route's code into the initial bundle.

That baseline is where the organisation starts, not a limit on it. When a concern earns its own
library (a `video` library for a player, a `world` library for 3D rendering, as Telo Ride 1
has, and so on), add it. A smaller, focused library that can be lazy-loaded on its own is
better than one that keeps growing. A further application needs its own ADR.

- **Dependency direction.** `quest` → `components`, `api`, `domain`, `world`, `video`; `video` → `api` (lazy YouTube embeds, ADR 0006); `domain` → `api`;
  `components` → `api` for types only; `world` → `api`, `domain`; `api` → nothing. `world` is
  the 3D scene and the only place that imports `three`; it is fetched by a dynamic import from
  the ride page. It has two more entry points with no 3D code in them: `@quest/world/support`,
  the check that decides whether to fetch it, and `@quest/world/map`, the ride map, which is
  drawn on a 2D canvas and shown whether or not the scene can be (ADR 0005). No library imports an app. `quest`'s
  `app.config.ts` is the composition root and binds every token, except those the first screen
  brings, which the lazy parent route binds so their code stays out of the initial bundle.
  ESLint enforces it. A new library takes its place in this direction, and the same change adds
  it to this rule and to the ESLint boundaries; it never depends on `quest`, and `api` still
  depends on nothing.
- Protocol rules (framing, checksums, command bytes) live in `domain`'s `protocol/` only;
  business rules (workout stepping, target vs. actual resistance, sessions) in `engine/`.
  Nothing outside `bluetooth/` touches `navigator.bluetooth`. Every feature runs end to end
  against the simulated bike.
- Prettier and angular-eslint own formatting and lint; CI fails on either.
- Current Angular: standalone components, signals for state, `OnPush` everywhere, zoneless.
- **Lazy loading and memory management come first.** They outrank convenience and any other
  frontend rule they conflict with; see *Lazy loading and memory* below.
- Selectors are `qs-*`; class, file and folder names omit the prefix.
- **Presentation lives in `components`.** A presentation component takes inputs, emits outputs
  and injects no app service, token or router. Pages and dialogs that orchestrate stay in the
  app.
- **File per type.** A component is `name.ts` + `name.html` + `name.scss` with
  `templateUrl`/`styleUrl`, never inline `template`/`styles`. No inline `style` in templates.
- **One encapsulated BEM stylesheet per component.** Default encapsulation, never
  `ViewEncapsulation.None`. The component is the block, named as in the design system;
  `block__element`, `block--modifier`; a state assistive technology must know is an attribute
  (`aria-current`, `aria-invalid`, `aria-pressed`, `disabled`) and is styled through it. Never
  style another component's block. Keep the mocks' BEM classes: e2e locators depend on them.
- Global styles are foundations only (tokens, `@font-face`, reset, utilities). Read tokens by
  role, never hex. Fonts are bundled and self-hosted, never loaded from a CDN.
- **Declare each `ng-content` slot once.** A component rendering `<a>` or `<button>` by
  condition puts its slots in one `<ng-template>` rendered with `ngTemplateOutlet` in both
  branches. A consumer `@if` wrapping several `[slot=…]` nodes loses the slot (NG8011): one `@if`
  per node.
- Logic with many cases (a store, a tracker, a pure helper) lives in a service or helper with
  its unit tests, never in a component.
- Each service has a contract and an injection token in `api`; components depend on the token.
- **No inline forms.** Button-triggered editing opens a CDK Dialog or navigates to a screen.
  Never hand-roll modals.
- A contract refuses with an error whose `code` a screen branches on; the rider sees a generic
  message. Device names and error strings are data, rendered as text, never as HTML.
- Every interaction works by touch on a phone and by keyboard on a desktop; touch targets are
  at least 44 × 44 px; colour is never the only carrier of a state.

## E2E (Playwright)

- **No real bike or Bluetooth, and no network beyond localhost.** A fixture installs a fake
  `navigator.bluetooth` that records every write and pushes notifications on demand; anything
  the app would fetch from another origin is answered by a fixture. An unexpected Bluetooth
  call, a request off localhost or a page error fails the spec. Hardware smoke tests are run by
  a person, never by an agent or CI.
- Page Object Model: one page object per screen or dialog owns the selectors. Never put a
  selector in a test. Specs import `test`/`expect` from the shared fixture.
- Only behaviour specs run by default. Visual, responsive and accessibility sweeps are written
  and kept current but run only when a person asks; no agent runs them or updates baselines
  unprompted. Update baselines only for intentional design changes, after changing the mock.
- Chromium only; never configure or run another browser.
- In unit tests, time-driven rules (keepalive, retries, workout ticks) advance a fake clock;
  never sleep.

## CI (GitHub Actions)

- The pipeline is always green and finishes in under 5 minutes in total. A flaky or slow check is
  fixed or removed, never retried.
- It runs only the few highest-value tests per feature: lint, build and one critical acceptance
  path each. Unit tests run locally, never in CI.
- A setting a deployed system needs is documented in the same change.
- Until `frontend/package-lock.json` exists the pipeline's jobs are skipped; the slice that
  scaffolds the workspace turns them on by adding it.

## Lazy loading and memory (the top frontend priority)

The rider runs Quest for an hour or more on a tablet or low-power laptop beside the bike, and
it has to stay as smooth at the end of the ride as at the start. A change that grows the initial
bundle or leaks memory is not done, whatever else it achieves.

- **Load only what is needed now.** Every route uses `loadComponent`/`loadChildren`; heavy or
  below-the-fold UI uses `@defer`; large libraries (Three.js, a renderer, video, charts) and
  whole feature libraries are imported dynamically, never from the initial chunk. Keep the
  initial bundle small and the `angular.json` budgets tight; raising a budget needs a reason in
  the change.
- **Release everything you acquire.** Whatever a component, service or scene creates, it tears
  down when its owner is destroyed: subscriptions (`takeUntilDestroyed`/`DestroyRef`), timers,
  intervals and `requestAnimationFrame` loops, event and Bluetooth notification listeners,
  observers, `AbortController`s, object URLs, media elements, and every
  Three.js geometry, material, texture, render target and renderer (`dispose()`).
- **Bound what grows.** Live data held during a ride (power and cadence traces) uses a
  fixed-size or windowed buffer, or is persisted and dropped from memory.
  Nothing accumulates without a limit for the length of a ride.
- **Scope state to its use.** Provide services at the route or component that needs them, not
  in `root`, unless the whole app shares them. A screen's state goes when the rider leaves it.
- **Prove it.** Leaving a screen returns its memory: a feature that allocates heavily (3D,
  video) is checked for a stable heap across repeated enter and leave, and
  like the visual and accessibility sweeps, these heap checks run only when a person asks.

## Low-power rendering

The frontend, anything it draws in 3D (Three.js, WebGPU, TSL) and their detail are scaled back
to run smoothly on low-power devices, while still using every technique that gives a beautiful,
realistic, high-quality picture. Choose the cheap form of a technique (baked, lower resolution,
fewer samples, LOD) before dropping it.

## Incremental implementation and ATDD (mandatory for product code)

Every change to user-impacting product code (the app and its libraries) needs a
requirement, a detailed design and a mock before implementation, and is built incrementally.
Mocks, designs, the design system, docs and test-only changes are exempt and get no tests.

Before writing product code, invoke and follow the `implementing-incrementally` skill, with ATDD:
plan small slices and finish one at a time. For each, write Given-When-Then criteria, write the
acceptance test (Playwright with page objects), run it to
prove it fails for the expected reason, then implement only that slice, refactor green and run
the regression checks before the next. No bulk implementation, no tests added afterwards, no
weakening tests to pass. Keep requirement, design, mock, tests and code aligned throughout.

Every issue that changes software follows `docs/definition-of-done.md`, in its order; the issue
templates carry its checklist.

Never write architecture tests: no structure, layout, naming, banned-API or spec-traceability
tests. A test suite proves behaviour.

## Skills

The skills in `.claude/skills/` (mirrored in `.agents/skills/` for other agents; keep the two
identical) are the ones Telo Ride 1 is built with, brought up to date from Fonti and Oggio:

| Skill | Use it to |
|---|---|
| `grilling`, `grill-me` | Question an idea until it is clear enough to write down |
| `engineering-requirements` | Write L1 and L2 requirements in `docs/specs/` |
| `writing-html-mocks` | Draw every screen and state in `docs/mocks/` |
| `extracting-design-systems` | Extract `docs/design-system/` from the mocks |
| `writing-software-design-documents` | Write a feature's design in `docs/detailed-designs/` |
| `estimating-designs` | Estimate journeys and slices |
| `writing-feature-prompts` | Write one ready-to-run prompt per slice in `docs/prompts/` |
| `angular-new-app`, `angular-developer` | Scaffold the workspace and write current Angular |
| `implementing-incrementally` | Build a slice with ATDD |
| `creating-videos` | Film a finished slice for `docs/videos/` |
| `time-bound-answers` | Answer within a time limit, such as "yes or no in 10 seconds" |
| `time-bound-requests` | Do a task within a time limit, such as "make a PR in 60 seconds" |

## Lessons learned and progress

Before a slice of `docs/detailed-journeys.md`, read `docs/lessons-learned.md` and apply the lessons
that fit. When the slice finishes, before it merges, add its entry there (what slowed it, new
lessons, and how each earlier lesson it applied worked) and update **% complete** in
`docs/detailed-journeys.md` and `docs/journeys.md`.
