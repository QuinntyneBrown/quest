# Mocks

The mocks are the design and the source of truth for the UI: every screen and dialog in every
state, as static HTML, written with the `writing-html-mocks` skill. `manifest.json` lists them.
The requirements, ADRs, detailed designs and code follow the mocks (`AGENTS.md`, *Design*).

Layout, once the first mock is drawn: `index.html` (the gallery), `manifest.json`, `pages/`,
`dialogs/` and `assets/`.

A study in progress has a folder of its own beside those (`ride/` is the first). Quest's mocks set its own visual direction; they are not Telo Ride's
(`AGENTS.md`, *Beautiful and state of the art*).

[`ui-behaviour.txt`](ui-behaviour.txt) is the plain-text brief sent to Magic Patterns: every
screen, how it behaves and the states to draw, from the requirements in `docs/specs/`. Where it
and the requirements differ, the requirements win.
