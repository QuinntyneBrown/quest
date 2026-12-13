# Quest

[![CI](https://github.com/QuinntyneBrown/quest/actions/workflows/ci.yml/badge.svg)](https://github.com/QuinntyneBrown/quest/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031.svg)

Quest is a riding app in the line of [Telo Ride](https://github.com/QuinntyneBrown/ride) and
[Telo Ride 1](https://github.com/QuinntyneBrown/ride-one). It pairs with a smart bike at home
over Bluetooth and sets the bike's resistance while you pedal. What sets it apart is its craft:
Quest is to be **the most beautiful, state-of-the-art app of the three.**

The frontend is the product: an Angular app that talks to the bike over Web Bluetooth in Chrome
or Edge, and finishes a ride on the device without a network.

## Contents

- [Project status](#project-status)
- [What makes Quest different](#what-makes-quest-different)
- [Tech stack](#tech-stack)
- [Supported bikes and browsers](#supported-bikes-and-browsers)
- [How it works](#how-it-works)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Build and test](#build-and-test)
- [Repository structure](#repository-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Code of conduct](#code-of-conduct)
- [Security](#security)
- [Support](#support)
- [License](#license)

## Project status

Quest is at the start. This repository holds the rules, skills and folder structure it will be
built with, copied from Telo Ride 1 and adapted. There is no product code yet, and Quest's
screens, rides and scope are not decided.

The order of work, each step with its skill in [`.claude/skills/`](.claude/skills/):

1. **Mission.** Quest's single L0 requirement, in `docs/specs/L0.md`.
2. **Requirements and journeys.** `docs/specs/L1.md` and `L2.md`, then
   [`docs/journeys.md`](docs/journeys.md).
3. **Mocks and design system.** Every screen and state in [`docs/mocks/`](docs/mocks/), and
   [`docs/design-system/`](docs/design-system/) extracted from them.
4. **Detailed designs**, in [`docs/detailed-designs/`](docs/detailed-designs/).
5. **The Angular workspace**, then one slice at a time, acceptance test first.

## What makes Quest different

- **Design first, to a higher bar.** Every screen has its own visual direction, drawn before it
  is built.
- **The current platform.** View transitions, container queries, scroll-driven animation,
  wide-gamut colour, and WebGPU for anything drawn in 3D.
- **Motion with a purpose,** which respects `prefers-reduced-motion`.
- **Never at the ride's cost.** Lazy loading, memory and low-power rendering still come first:
  Quest stays as smooth at the end of a ride as at the start.

[`AGENTS.md`](AGENTS.md) has the full rules.

## Tech stack

The same as Telo Ride 1.

| Layer | Choice |
|---|---|
| App | Angular 22: standalone components, signals, `OnPush`, zoneless; a multi-project workspace |
| Language and styles | TypeScript 6, SCSS with BEM, design tokens read by role |
| Bike | Web Bluetooth: Echelon and the Fitness Machine Service (FTMS) |
| 3D | Three.js with the WebGPU renderer and TSL, in a lazy chunk |
| Unit tests | Vitest, on a fake clock |
| Behaviour specs | Playwright on Chromium, with page objects and a fake `navigator.bluetooth` |
| Lint and format | angular-eslint (with dependency boundaries) and Prettier |
| Hosting | Static files; no backend |
| CI | GitHub Actions: lint, build and one critical acceptance path per feature, under 5 minutes |

## Supported bikes and browsers

The target, as for Telo Ride 1:

- **Bikes:** the Echelon EX-5s, EX-3, EX-8s and Connect Sport, and other bikes that speak the
  Bluetooth Fitness Machine Service (FTMS).
- **Browsers:** Chrome or Edge, over HTTPS (or `http://localhost`), on Windows, macOS, Linux,
  ChromeOS or Android. Safari, Firefox and every browser on iOS have no Web Bluetooth.

## How it works

```
Smart bike ──BLE──▶ domain/bluetooth ──▶ domain/protocol ──▶ domain/engine ──▶ quest (screens)
                    (Web Bluetooth)      (frames, checksums)  (plan, session)
```

| Project | Responsibility |
|---|---|
| `frontend/projects/api` (`@quest/api`) | Contracts, types and injection tokens |
| `frontend/projects/domain` (`@quest/domain`) | The bike and its rules: `protocol/`, `bluetooth/`, `engine/`, `storage/` |
| `frontend/projects/components` (`@quest/components`) | Presentation components, named as in the design system |
| `frontend/projects/quest` | The app: pages, dialogs and the composition root |

Dependencies run one way, and ESLint enforces it. Every route is lazy-loaded, and only
`domain/bluetooth/` touches `navigator.bluetooth`. These projects are the planned baseline; none
exists yet.

## Prerequisites

- [Node.js](https://nodejs.org) 24 or later, with npm
- Chrome or Edge
- To ride real hardware: a supported bike, and a computer, tablet or phone with Bluetooth Low
  Energy turned on

## Getting started

```shell
git clone https://github.com/QuinntyneBrown/quest.git
cd quest
```

There is nothing to run yet. Once the workspace is scaffolded:

```shell
cd frontend
npm ci
npm start                                 # http://localhost:4200
```

`http://localhost:4200/?simulate` will ride a simulated bike, with no hardware.

## Build and test

These commands apply once the workspace exists.

| Task | Command | Scope |
|---|---|---|
| Format and lint | `cd frontend && npm run format:check && npm run lint` | Prettier, angular-eslint and its dependency boundaries |
| Unit tests | `cd frontend && npm test` | The unit tests of every frontend project, on a fake clock |
| Build | `cd frontend && npm run build` | The production build, within the `angular.json` bundle budgets |
| Behaviour specs | `cd frontend && npx playwright install chromium && npm run e2e` | Playwright on Chromium, with page objects, against a fake `navigator.bluetooth`, with no request off localhost |
| Everything | `node tools/verify/verify.mjs` | All of the above, side by side; run it before you push |

No automated test uses a real bike or Bluetooth, or a network beyond localhost.
[CI](.github/workflows/ci.yml) runs lint, the production build and one critical acceptance path
per feature in under 5 minutes; its jobs are skipped until `frontend/package-lock.json` exists.
Unit tests run only locally.

## Repository structure

```
quest/
├── frontend/                        The Angular workspace and its Playwright specs
│   ├── projects/                      api, domain, components and the quest app
│   └── e2e/                           Behaviour specs, fixtures and page objects
├── docs/
│   ├── journeys.md                  The journeys, by value added, with % complete
│   ├── detailed-journeys.md         Each journey split into slices
│   ├── lessons-learned.md           What each slice taught
│   ├── specs/                       Requirements: L0 (mission), L1 (high level), L2 (acceptance criteria)
│   ├── detailed-designs/            One design per feature, grouped by subsystem
│   ├── mocks/                       HTML mocks, the source of truth for the UI
│   ├── design-system/               Tokens and components extracted from the mocks
│   ├── adr/                         Architecture decision records
│   ├── protocol/                    Echelon Bluetooth message and frame reference
│   ├── prompts/                     One ready-to-run prompt per slice
│   ├── plans/                       Plans for a journey before its slices are written
│   ├── videos/                      A narrated film of each slice
│   ├── screenshots/                 Screenshots taken while verifying a slice
│   └── readme/                      Images this README shows
├── tools/                           verify, and the video tools
├── .claude/skills/                  The skills Quest is built with
├── .agents/skills/                  The same skills, for other coding agents
└── .github/                         CI workflow, issue and pull request templates
```

## Documentation

| Document | Description |
|---|---|
| [AGENTS.md](AGENTS.md) | Quest's purpose, the architecture rules and the required workflow |
| [Requirements](docs/specs/) | The mission (L0), L1, and acceptance criteria in L2 |
| [User journeys](docs/journeys.md) | The journeys and progress; slices in [detailed journeys](docs/detailed-journeys.md) |
| [Mocks](docs/mocks/) | Every page, dialog and state, the source of truth for the UI |
| [Design system](docs/design-system/) | Tokens and components extracted from the mocks |
| [Detailed designs](docs/detailed-designs/) | One design per feature, with C4, class and sequence diagrams |
| [Architecture decisions](docs/adr/README.md) | Why the architecture is the way it is |
| [Echelon protocol](docs/protocol/echelon-ble-messages.md) | The Bluetooth messages and their [frames](docs/protocol/echelon-ble-frames.md) |
| [Lessons learned](docs/lessons-learned.md) | What each slice taught |

## Contributing

Contributions are welcome. Before you open a pull request, read
[`CONTRIBUTING.md`](CONTRIBUTING.md) for the workflow and [`AGENTS.md`](AGENTS.md) for the
architecture rules. In summary:

- Every change to product code needs a requirement, a detailed design and a mock before any code
  is written.
- Work in small slices, and write the failing acceptance test first.
- Keep the requirements, designs, mocks, tests and code consistent with each other.
- Lazy loading and memory come first: a change that grows the initial bundle or leaks memory is
  not done.
- A screen that looks like a template is not done either.

## Code of conduct

This project has adopted the [Contributor Covenant](CODE_OF_CONDUCT.md). By participating, you are
expected to uphold this code.

## Security

Do not report security vulnerabilities through public GitHub issues. See [`SECURITY.md`](SECURITY.md)
for how to report one privately.

## Support

See [`SUPPORT.md`](SUPPORT.md) for how to ask a question, report a bug or request a feature.

## License

Copyright (c) 2026 Quinntyne Brown. Licensed under the [MIT License](LICENSE).

Quest is an independent project and is not affiliated with or endorsed by Echelon Fitness.
