# 0002. Library entry points per concern

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

AGENTS.md makes lazy loading the top frontend priority: the first screen loads only what it
needs, and the ride flow's code stays out of the initial bundle. The libraries were each imported
through one barrel, `@quest/domain` and `@quest/components`.

The build does not split a barrel by who uses what. Once the initial chunk imports anything from
a barrel, everything a lazy chunk imports from the same barrel is placed in the initial chunk as
well. In the app shell slice (#28) the simulated bike link, the bike model and the protocol codec
were in `main` because `app.config.ts` imports `SystemClock` from the same barrel, and the
not-found page's `Btn` and `Empty` were in `main` because the header's parts come from the same
barrel. The lazy chunks that should have held them were a few hundred bytes. The cost was 9 kB
then and would have grown with the engine, the stores and the ride screen (issue #85).

## Decision

- `@quest/domain` and `@quest/components` have **no root entry point**. Each has one entry point
  per concern, an `index.ts` in that concern's folder:
  - `@quest/domain/<concern>`: `protocol`, `bluetooth`, `engine`, `storage`, `clock`, and any
    folder added later.
  - `@quest/components/<block>`: one per component, named as its block (`btn`, `nav-link`,
    `app-header`).
- `@quest/api` stays one entry point. It holds contracts, types and injection tokens only, which
  are small and shared by the first screen and the lazy routes alike.
- Inside a library, files import each other by relative path, never through an entry point.
- Nothing imports deeper than an entry point (`@quest/domain/bluetooth/simulated-bike` is
  refused). ESLint enforces all of this in `frontend/eslint.config.mjs`.
- The entry points are TypeScript path mappings in `frontend/tsconfig.json`
  (`@quest/domain/*`, `@quest/components/*`). The libraries are not built or published on their
  own, so they need no packaging configuration.
- The initial budget's warning moves from 250 kB to 265 kB; the error stays at 280 kB. With the
  lazy code out of it the initial bundle measures 258 kB raw (69 kB transfer), nearly all of it
  Angular and its router, which the scaffold that set 250 kB did not yet use.

## Consequences

- A lazy route's code stays in its own chunk, whatever the first screen imports from the same
  library. After the change `main` fell from 267 kB to 258 kB and the ride flow's and the
  not-found page's chunks hold their own code.
- An import names where a thing lives, so a move between concerns changes its importers.
- A new folder in `domain` or a new component needs its `index.ts`; nothing else is registered.
- A concern that the first screen and a lazy route both import still shares one chunk. If such
  a concern grows, split it into two entry points or give it its own library, as AGENTS.md
  already allows.
- A heavy feature library (`world`, `video`) is still imported dynamically, as before.
