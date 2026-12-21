# App shell, form factors and accessibility

## Overview

The app shell is what every screen stands on: the Angular application, its lazy routes, its
global styles and its security policy. It carries the cross-cutting requirements: Quest opens
fast, every screen fits every form factor and every route is accessible, motion respects the
rider's setting, and nothing leaves the device but the YouTube player's traffic.

**form factor** — screen class Quest is drawn for: an 11-inch tablet in landscape (1194 × 834), a
desktop of 1024 px and wider, a phone in portrait and a tablet in portrait

**initial bundle** — JavaScript and CSS loaded before the first screen renders

**content security policy (CSP)** — browser rule set naming the origins a page may load from or
connect to

## Description

- **`app.routes.ts`** (`quest`) — every route uses `loadComponent` or `loadChildren`. The ride
  flow (`/routes/:id/ride`, `/ride/**`) is one lazy parent, the `RideFlow` component, which
  provides `BIKE_LINK`, `RIDE_ENGINE` and the ride's services as component providers, so their
  code stays out of the first screen and their state goes when the rider leaves the flow.
- **Entry points** — `@quest/domain` and `@quest/components` are imported by concern
  (`@quest/domain/bluetooth`, `@quest/components/btn`), never through one barrel, so what a lazy
  route imports stays in that route's chunk ([ADR 0002](../../../adr/0002-library-entry-points-per-concern.md)).
- **`angular.json` budgets** — an initial budget of `300` kB (warning) and `320` kB (error), raw
  ([ADR 0003](../../../adr/0003-initial-bundle-budget.md)); about 263 kB of the measured 283 kB is
  Angular itself. There is also a per-component style budget of 4 kB (warning) and 6 kB (error), set by the scaffolding slice and checked by
  `ng build` in CI (L2-028). Three.js, `@quest/world` and `@quest/video` are imported dynamically
  only.
- **`app.config.ts`** — the composition root: zoneless change detection, the router with view
  transitions, and every token that is not the ride flow's.
- **View transitions** — `withViewTransitions()`; the global stylesheet keeps the transitions to a
  cross-fade and sets them to none under `prefers-reduced-motion: reduce` (L2-020). Under
  reduced motion the router also skips the transition as it is created, so nothing animates.
- **Global styles** — tokens, `@font-face` for the self-hosted Inter and Barlow Condensed, the
  reset and utilities, taken from the mocks' `tokens.css`. Components read tokens by role.
  `styles.scss` only gathers the four partials in `projects/quest/src/styles/`; the fonts and
  their licences ship from `projects/quest/public/fonts/` and are read from `/fonts/`. Dark
  follows `prefers-color-scheme` and overrides the semantic tier only, so the cockpit tokens
  stay dark in both themes.
- **Layout** — container queries in each component and the breakpoints of the mocks (40, 48 and
  64 rem); touch targets come from `--target-min` (2.75 rem, 44 px) (L2-026).
- **Accessibility** — skip link, one `<h1>` per screen, visible focus rings from the tokens, CDK
  Dialog focus trapping and live regions for notices. WCAG 2.2 AA is checked by the axe sweep in
  `e2e/`, which runs when a person asks (L2-027).
- **CSP** — a `<meta http-equiv="Content-Security-Policy">` in `index.html`: `default-src 'self'`;
  `script-src 'self'`; `style-src 'self' 'unsafe-inline'` for Angular component styles; `img-src 'self' https://i.ytimg.com`;
  `frame-src https://www.youtube-nocookie.com`; `connect-src 'self' https://www.youtube.com/oembed`
  (oEmbed titles); `object-src 'none'`; `base-uri 'self'`. No other origin is allowed, so no ride
  data can leave (L2-029).
- **Not-found page** — the wildcard route, with a way back to the routes: `NotFoundPage` in
  `quest`, drawn with `Empty` and `Btn`.
- **Shell** — `App` (`qs-root`) holds the skip link, `AppHeader` and the outlet inside
  `<main id="main">`. The skip link focuses `<main>` in code: with `<base href="/">` a bare
  `#main` link would load the home page. The header's parts are presentation components in
  `@quest/components` that inject no router: `AppHeader` (`.app-header`, slots `wordmark`, `nav`
  and `rider`), `Wordmark`, `Icon`, and `NavLink` and `Btn`, whose selectors sit on the `<a>` or
  `<button>` itself (`a[qs-nav-link]`, `a[qs-btn]`), so the app puts `routerLink` on the same
  element. On a phone a `NavLink` shows its icon only; its label is hidden from sight, not from
  assistive technology, so the link keeps its name.
- **Pages not built yet** — a route whose slice has not been built loads `PlaceholderPage`, which
  shows the page's one `<h1>` from the route's data. Each slice replaces its route's
  `loadComponent`.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Not found** (page, `/*`): [`default`](../../../mocks/pages/not-found/default.html).
- **Unsupported browser** (page, `/`): [`default`](../../../mocks/pages/unsupported/default.html).

Every mock in [`docs/mocks/index.html`](../../../mocks/index.html) is drawn for the four form factors and in light and dark; the shell holds the tokens, fonts and layout rules they share.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-020` | `L1-008` | **Respect reduced motion.**<br>1. Given `prefers-reduced-motion: reduce`, when the rider moves between screens, then the transitions are instant or a fade, and the ride camera does not sway or shake. |
| `L2-026` | `L1-008` | **Form factors.**<br>1. Given an 11-inch tablet in landscape (1194 × 834), a desktop of 1024 px wide or more, and a phone and a tablet in portrait, when the rider opens each screen, then nothing overlaps, is cut off or scrolls sideways, and every control is reachable.<br>2. Given any screen, when the rider uses it by touch, then every target is at least 44 × 44 px. |
| `L2-027` | `L1-008` | **Accessible.**<br>1. Given any screen, when it is checked against WCAG 2.2 AA, then it passes, including contrast, focus visible, keyboard operation and names for every control. |
| `L2-028` | `L1-009` | **Fast to open.**<br>1. Given the built app, when its budgets are checked, then the initial bundle stays within the budget set in `angular.json`, and every route is loaded lazily. |
| `L2-029` | `L1-005` | **No data leaves the device.**<br>1. Given any ride, when it is recorded and saved, then no ride data is sent over the network.<br>2. Given the app, when it requests anything, then the only origins outside its own are YouTube's, and only for the player of L2-023; a content security policy allows no other. |

## Diagrams

### System context

The rider opens Quest in the browser; the only outside origin it may reach is YouTube's.

![C4 system context: app shell, form factors and accessibility](diagrams/c4-context.png)

### Containers

The `quest` application loads every route lazily and imports `@quest/world` and `@quest/video` only from the ride page.

![C4 container view: app shell, form factors and accessibility](diagrams/c4-container.png)

### Components

The routes, the composition root, the global styles and the CSP are the four parts every screen shares.

![C4 component view: app shell, form factors and accessibility](diagrams/c4-component.png)

### Class structure

The ride flow is one lazy route with its own providers, so leaving it releases the link, the engine and the recorder.

![Class diagram: app shell, form factors and accessibility](diagrams/class-structure.png)

### Behaviour — open Quest and reach the ride

The first screen loads within the budget; each later screen loads on navigation, the 3D and video libraries only on the ride page, under a CSP that allows YouTube alone (L2-028, L2-029 AC2, L2-020).

![Sequence diagram: open quest and reach the ride](diagrams/sequence-open.png)

## Static hosting (ADR 0007)

A navigation to a client route returns index.html with security headers.
A missing asset returns 404. The build contains staticwebapp.config.json.
The deploy job depends on all three checks and stays disabled until the
host variables are present. See [deployment](../../../deployment.md).

## Offline startup (L2-035)

The production build emits the Angular service worker, its hashed resource manifest
and the standalone app manifest. After bootstrap the browser registers the worker.
Initialization prefetches the complete riding set including all six local sceneries.
Scripts are cached as bytes and evaluated only on demand. No third-party response
or IndexedDB data enters the cache. Registration failure leaves the online app usable.
Eviction requires another online visit.

```mermaid
sequenceDiagram
  Rider->>Quest: Open online
  Quest->>Worker: Register and initialize
  Worker->>Cache: Store versioned local assets
  Rider->>Worker: Open setup offline
  Worker->>Cache: Read shell and lazy dependencies
  Cache-->>Quest: Start ride
  Quest->>IndexedDB: Save summary
```

The link-action target uses the 44 px minimum in both dimensions. Short actions
such as Edit keep the same centered label within the larger hit area (L2-026).

## Local releases (L2-036)

Include VERSION as text in the lazy HomePage. Render its trimmed value at the end of every [Routes state](../../../mocks/pages/home/default.html).
A Windows task starts a loopback HTTPS server. The private key stays outside the site and repository.
Reuse the static host rules from ADR 0007 and offline updates from ADR 0008.
A local Git hook checks staged issue transitions on main. Publish committed content with an atomic pointer switch after a successful build. Keep the preceding build for in-flight requests. See [installation](../../../deployment.md).

```mermaid
sequenceDiagram
  Developer->>Git: Commit Completed issue
  Git->>Git: Stage next VERSION
  Git->>Publisher: Publish main
  Publisher->>Angular: Build with VERSION
  alt success
    Publisher->>Host: Switch pointer
  else failure
    Publisher->>Developer: Report error and retain build
  end
  Rider->>Host: Open Routes
  Host-->>Rider: Quest with version
```

## Home Wi-Fi (L2-037, L1-015)

The rider enables sharing on one Windows Wi-Fi profile. A limited task runs the same static host with a separate IP binding and watches the same release pointer. The supervisor checks the saved network identity and address before launching Node and periodically while it runs. Windows restricts inbound access to the selected subnet. Node checks the peer subnet and exact authority again.

PowerShell generates a single-use CA in memory. Only the server key persists in the rider's local profile. The rider transfers the public root through a trusted channel and verifies its fingerprint. See [installation and removal](../../../deployment.md).

### Acceptance criteria

1. Given an enabled home Wi-Fi address and a tablet trusting the exported public certificate, when the rider opens a route by IP, then TLS verifies the IP and Quest serves the current release with L2-029 headers.
2. Given a different host header or an off-subnet client, when it requests Quest, then it receives no release. The loopback address remains available independently.
3. Given a fresh installation, when sharing has not been enabled, then only loopback serves Quest. Enabling sharing keeps all private keys outside the site and repository.

![Open Quest on home Wi-Fi](diagrams/sequence-wifi.png)

## Fullscreen (L2-038, L1-008)

App projects a Fullscreen control after the rider switch even with no rider. The immersive route puts it in the cockpit. A CDK dialog projects its own control inside the focus trap. Each instance reads the document on creation and on fullscreenchange through an Angular host listener. The browser owns the state. No saved preference, navigation handler or ride dependency is needed. The button uses the compact BtnRound variant outside the cockpit.

1. Given a running ride with fullscreen available, when the rider selects Fullscreen then Exit fullscreen or uses browser exit, then the control follows the actual display without restarting the clock or releasing the screen lock.
2. Given unavailable or refused fullscreen, on any screen, when the rider opens Quest or requests fullscreen, then the control is absent or remains ready to retry respectively and the ride continues.
3. Given a visible ride, when screen wake lock is available, then Quest requests it, reacquires it on return to visibility and releases it on departure. Refusal leaves riding available.
4. Given a supported phone, tablet or desktop, when the rider opens any page or dialog, then one reachable control offers Fullscreen or Exit fullscreen according to the browser.
5. Given fullscreen, when the rider changes pages, starts or leaves a ride or closes a dialog, then Quest stays fullscreen until the rider or browser exits.

![Fullscreen across pages](../../ride/ride-screen/diagrams/sequence-fullscreen.png)
