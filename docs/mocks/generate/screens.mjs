// Every screen of Quest in every state. Each state returns { desc, body, notes? }.
// Copy follows docs/specs (L2 IDs in `requirements`) and docs/mocks/ui-behaviour.txt;
// the look follows the Magic Patterns designs; the scene is the ride/ study.
import {
  ROUTES, routeById, routeMinutes, routeSeconds, timeline, workCount, LOOKS, lookName, RIDERS, riderById,
  HOUSEHOLD, EVERYONE, SCENERIES, VIDEOS, RIDES, bestFor, leaderboard, ridesFor, ordinal, day, longDay, when,
  clock, kj, KINDS,
} from './data.mjs'
import {
  esc, page, dialog, img, icon, avatar, figure, header, segmentTag, legend, profile, routeMeta, cockpit,
  workMoment, wordmark,
} from './ui.mjs'

const PYRAMID = routeById('pyramid-30')
const BIKE = 'ECH-SPORT-4B21'

/* ---------- Shells ------------------------------------------------------------- */

const toastRegion = (inner = '') => `<div class="toast-region" role="status" aria-live="polite">${inner}</div>`

function shell(active, rider, main, { toasts = '', banner = '' } = {}) {
  return `${header(active, rider)}${banner}
<main id="main" class="container page">${main}</main>
${toastRegion(toasts)}`
}

const alert = (tone, title, text, actions = '', ic) => `<div class="alert alert--${tone}" role="${tone === 'danger' ? 'alert' : 'status'}">${icon(
  ic ?? { info: 'info', success: 'check', warning: 'alert', danger: 'alert' }[tone],
)}<div class="alert__body"><p class="alert__title">${title}</p>${text ? `<p>${text}</p>` : ''}${actions ? `<div class="alert__actions">${actions}</div>` : ''}</div></div>`

const sk = (cls, style = '') => `<span class="skeleton ${cls}"${style ? ` style="${style}"` : ''}></span>`

/** A dialog over its page: the page is inert behind a backdrop (L2-027). */
function overDialog(pageBody, panel, { cockpitDialog = false, size = '' } = {}) {
  return `<div inert aria-hidden="true">${pageBody}</div>
<div class="backdrop"></div>
<div class="dialog${cockpitDialog ? ' dialog--cockpit' : ''}" role="dialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-desc" data-dismiss-on-escape>
  <div class="dialog__panel${size}">${panel}</div>
</div>`
}

const closeBtn = () => `<button class="btn btn--ghost btn--icon" type="button" aria-label="Close">${icon('x')}</button>`

/* ---------- Who's riding -------------------------------------------------------------- */

function ridersBody(list, { lede, current } = {}) {
  const cards = list
    .map((r) => `<a class="rider-card" href="${page('home')}"${r.id === current ? ' aria-current="true"' : ''}>${avatar(r.look, 'rider-avatar--lg')}<span class="rider-card__name">${esc(r.name)}</span><span class="rider-card__meta">${r.lastRode ?? 'New'}</span></a>`)
    .join('')
  return `<header class="app-header"><div class="container app-header__inner">${wordmark()}</div></header>
<main id="main" class="container page">
  <h1 class="page__title">Who's riding?</h1>
  <p class="page__lede">${lede ?? 'Pick your name so your rides and bests stay yours. No passwords; everything stays on this device.'}</p>
  <div class="riders">${cards}
    <a class="rider-card rider-card--add" href="${dialog('add-rider')}"><span class="rider-avatar rider-avatar--lg">${icon('plus', 'icon icon--lg')}</span><span class="rider-card__name">Add a rider</span><span class="rider-card__meta">Just a name</span></a>
  </div>
</main>
${toastRegion()}`
}
const household = () => HOUSEHOLD.map(riderById)

const riders = {
  id: 'riders', kind: 'page', title: "Who's riding", route: '/riders', requirements: ['L2-030', 'L2-018', 'L2-026', 'L2-027'],
  states: {
    default: () => ({
      desc: 'The four riders on this device as large cards, and a card to add a rider.',
      body: ridersBody(household(), { current: 'quinn' }),
      notes: [{ at: 'top: 5rem; right: 1rem;', text: 'Opens first when no rider is chosen, and from the rider button in every header. Choosing a card makes that rider current and goes to Routes. Quinn is outlined as the rider chosen last.' }],
    }),
    loading: () => ({
      desc: 'Rider cards while the device storage opens.',
      body: `<header class="app-header"><div class="container app-header__inner">${wordmark()}</div></header>
<main id="main" class="container page" aria-busy="true"><h1 class="page__title">Who's riding?</h1><p class="page__lede">Pick your name so your rides and bests stay yours. No passwords; everything stays on this device.</p>
<div class="riders">${Array.from({ length: 4 }, () => `<div class="rider-card" aria-hidden="true">${sk('skeleton--circle', 'width:4.5rem;height:4.5rem')}${sk('skeleton--title', 'width:50%')}${sk('skeleton--text', 'width:70%')}</div>`).join('')}</div></main>${toastRegion()}`,
    }),
    empty: () => ({
      desc: 'First run: no riders yet, a welcome and one card to add a rider.',
      body: ridersBody([], { lede: 'Welcome to Quest. Add your name to start. Your rides, bests, look and playlist stay yours, on this device, with no account and no password.' }),
    }),
    error: () => ({
      desc: 'Device storage could not be opened, so riders cannot be listed.',
      body: `<header class="app-header"><div class="container app-header__inner">${wordmark()}</div></header>
<main id="main" class="container page"><h1 class="page__title">Who's riding?</h1>
<div class="empty empty--error"><div class="empty__icon">${icon('database', 'icon icon--lg')}</div><p class="empty__title">Quest can't open this device's storage</p>
<p class="empty__text">Riders, rides and bests are kept in the browser. A private window or a full disk can block it. Close private browsing or free some space, then try again.</p>
<div class="empty__actions"><button class="btn btn--primary" type="button">${icon('refresh')}Try again</button></div></div></main>${toastRegion()}`,
    }),
    long: () => ({
      desc: 'Eight riders share the device; the cards wrap into rows.',
      body: ridersBody(RIDERS, { current: 'quinn' }),
    }),
    edge: () => ({
      desc: 'Longest name allowed, accented names and a name holding markup, shown as text.',
      body: ridersBody(
        [
          { name: 'Maximiliana Featherstonehaugh', look: 'tall-slim-green', lastRode: 'Last rode today' },
          { name: '<b>Ana</b>', look: 'short-slim-white', lastRode: 'Last rode Sat' },
          { name: 'Zoë Ångström', look: 'short-slim-purple', lastRode: null },
          { name: 'Quinn', look: 'tall-muscular-red', lastRode: 'Last rode Tue', id: 'quinn' },
        ],
        { current: 'quinn' },
      ),
      notes: [{ at: 'bottom: 5rem; right: 1rem;', text: 'Names are text. "&lt;b&gt;Ana&lt;/b&gt;" is shown literally, never as bold (L2-030 AC6). A 29-character name wraps inside its card.' }],
    }),
  },
}

/* ---------- Home: choose a route ------------------------------------------------------- */

function placeOf(routeId, riderId, riders = HOUSEHOLD) {
  const board = leaderboard(routeId, riders)
  const me = board.find((x) => x.rider.id === riderId)
  return me ? `${ordinal(me.place)} of ${board.length}` : null
}

function routeCard(route, riderId, { feature = false, noBests = false } = {}) {
  const best = noBests ? null : bestFor(riderId, route.id)
  const place = noBests ? null : placeOf(route.id, riderId)
  const pb = noBests
    ? `<span class="pb"><span class="pb__label">PB</span><span class="pb__value">—</span></span>`
    : best
      ? `<span class="pb"><span class="pb__label">PB</span><span class="pb__value">${kj(best.workKJ)}</span><span class="unit">kJ</span></span>`
      : `<span>Not ridden yet</span>`
  const placeHtml = place ? `<span class="place">${icon('trophy', 'icon icon--sm')}${place}</span>` : ''
  if (feature)
    return `<a class="route-card route-card--feature" href="${page('route')}"><span class="route-card__name">${route.name}</span><span class="route-card__meta">${routeMeta(route)}</span><p>${route.description}</p>${profile(route)}<span class="cluster">${pb}${placeHtml}</span></a>`
  return `<a class="route-card" href="${page('route')}"><span class="route-card__name">${route.name}</span><span class="route-card__meta">${routeMeta(route)}</span>${profile(route)}<span class="route-card__foot">${pb}${placeHtml}<span class="route-card__go">${icon('arrow-right')}</span></span></a>`
}

const versionFooter = '<footer class="routes__version">Quest v1.0.0</footer>'

function homeBody(riderId, { noBests = false, alertHtml = '', banner = '' } = {}) {
  const r = riderById(riderId)
  const last = ridesFor(riderId).at(-1)
  const feature = last ? routeById(last.route) : null
  const rest = ROUTES.filter((x) => x !== feature)
  return shell(
    'home',
    riderId,
    `<div class="page-header"><div><h1>What are we riding, ${esc(r.name)}?</h1><p class="page__lede">Hand-built interval routes. Quest sets the resistance; you set the pace.</p></div>${legend()}</div>
  ${alertHtml}
  ${feature ? `<h2 class="section-label">Ride it again</h2>${routeCard(feature, riderId, { feature: true, noBests })}<h2 class="section-label">All routes</h2>` : '<h2 class="section-label">All routes</h2>'}
  <div class="routes">${rest.map((x) => routeCard(x, riderId, { noBests })).join('')}</div>${versionFooter}`,
    { banner },
  )
}

const home = {
  id: 'home', kind: 'page', title: 'Routes', route: '/', requirements: ['L2-006', 'L2-015', 'L2-030', 'L2-031', 'L2-026', 'L2-036', 'L2-038'],
  not_applicable: { empty: 'Routes ship with the app and are validated at build (L2-004 AC3); the list is never empty.' },
  states: {
    default: () => ({
      desc: "Quinn's routes: the one ridden last as a feature, the rest as cards with profile, PB and leaderboard place.",
      body: homeBody('quinn'),
      notes: [{ at: 'top: 9rem; right: 1rem;', text: 'Each profile bar is a segment: width is its time, height its target resistance. Work bars are hatched as well as red, so they never rely on colour (L2-006 AC1).' }],
    }),
    loading: () => ({
      desc: 'Route cards with skeletons for the bests while device storage is read.',
      body: shell('home', 'quinn', `<div class="page-header"><div><h1>What are we riding, Quinn?</h1><p class="page__lede">Hand-built interval routes. Quest sets the resistance; you set the pace.</p></div>${legend()}</div>
  <h2 class="section-label">All routes</h2><div class="routes" aria-busy="true">${ROUTES.map((x) => `<div class="route-card"><span class="route-card__name">${x.name}</span><span class="route-card__meta">${routeMeta(x)}</span>${profile(x)}<span class="route-card__foot">${sk('skeleton--text', 'width:6rem')}${sk('skeleton--text', 'width:4rem')}</span></div>`).join('')}</div>${versionFooter}`),
      notes: [{ at: 'top: 9rem; right: 1rem;', text: 'Routes ship with the app, so names and profiles draw at once; only the bests and places wait for storage.' }],
    }),
    error: () => ({
      desc: 'Bests could not be read; routes still show and can be ridden.',
      body: homeBody('quinn', {
        noBests: true,
        alertHtml: alert('warning', "Your bests couldn't be loaded", 'You can still ride any route. Bests and places come back when storage opens.', `<button type="button">Try again</button>`),
      }),
    }),
    'new-rider': () => ({
      desc: 'Theo has never ridden: every route says Not ridden yet and nothing is featured.',
      body: homeBody('theo'),
    }),
  },
}

/* ---------- Route details ---------------------------------------------------------------- */

function trend(rides, best) {
  if (!rides.length) return ''
  const w = 320
  const h = 96
  // Scale from counted rides only; a ride ended early sits on the floor so it never squashes the line.
  const counted = rides.filter((r) => !r.endedEarly)
  const vals = (counted.length ? counted : rides).map((r) => r.workKJ)
  const min = Math.min(...vals) - 10
  const max = Math.max(...vals) + 6
  const pts = rides.map((r, i) => ({
    r,
    x: rides.length === 1 ? w / 2 : 12 + (i * (w - 24)) / (rides.length - 1),
    y: r.endedEarly ? h - 8 : h - 12 - ((r.workKJ - min) / (max - min)) * (h - 32),
  }))
  const line = pts.filter((p) => !p.r.endedEarly).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  return `<svg class="trend" viewBox="0 0 ${w} ${h}" role="img" aria-label="Work energy by ride, oldest to newest: ${rides.map((r) => `${day(r.date)} ${kj(r.workKJ)} kJ${r.endedEarly ? ' ended early' : ''}${best && r.id === best.id ? ' best' : ''}`).join(', ')}">
  <polyline class="trend__line" points="${line}"/>
  ${pts.map((p) => `<circle class="trend__dot${best && p.r.id === best.id ? ' trend__dot--best' : p.r.endedEarly ? ' trend__dot--early' : ''}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${best && p.r.id === best.id ? 7 : 4.5}"/>`).join('')}
  ${pts.filter((p) => best && p.r.id === best.id).map((p) => `<text class="trend__label" x="${p.x.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle">PB</text>`).join('')}
</svg>`
}

function leaderboardList(routeId, viewer, riders = HOUSEHOLD) {
  const board = leaderboard(routeId, riders)
  if (!board.length)
    return `<div class="empty empty--compact panel"><div class="empty__icon">${icon('trophy', 'icon icon--lg')}</div><p class="empty__title">No one has finished this route yet.</p><p class="empty__text">Be the first. Your best sets the mark for everyone on this device.</p></div>`
  return `<ol class="leaderboard">${board
    .map(
      (x) => `<li class="leaderboard__row"${x.rider.id === viewer ? ' aria-current="true"' : ''}><span class="leaderboard__place">${x.place === 1 ? `${icon('trophy')}<span class="visually-hidden">1st</span>` : ordinal(x.place)}</span>${avatar(x.rider.look)}<span class="leaderboard__name">${esc(x.rider.name)}${x.rider.id === viewer ? '<span class="leaderboard__you">You</span>' : ''}<small>${day(x.ride.date)}</small></span><span class="leaderboard__kj num">${kj(x.ride.workKJ)}<span class="unit">kJ</span></span></li>`,
    )
    .join('')}</ol>`
}

function routeBody(routeId, viewer, { riders = HOUSEHOLD, error = false } = {}) {
  const route = routeById(routeId)
  const rides = ridesFor(viewer, routeId)
  const best = bestFor(viewer, routeId)
  const tags = (r) =>
    best && r.id === best.id ? `<span class="tag tag--pb">${icon('star')}PB</span>` : r.endedEarly ? '<span class="tag tag--early">Ended early</span>' : ''
  const yours = error
    ? alert('warning', "Your rides on this route couldn't be loaded", 'The route is fine to ride. Your history and the leaderboard come back when storage opens.', '<button type="button">Try again</button>')
    : best
      ? `<div class="best"><span class="best__value num">${kj(best.workKJ)}</span><span class="unit">kJ work energy</span></div><p class="text-caption">Set ${longDay(best.date)}</p>
      <h3 class="section-label">Your rides on this route</h3>${trend(rides, best)}
      <ul class="ride-list">${rides.map((r) => `<li><span class="ride-list__date">${day(r.date)}</span><span class="ride-list__kj num">${kj(r.workKJ)}</span><span class="unit">kJ</span><span class="ride-list__tag">${tags(r)}</span></li>`).join('')}</ul>`
      : `<p class="best"><span class="best__value num">—</span></p><p class="text-muted">Not ridden yet. Finish this route once and it becomes your best.</p>`
  return shell(
    'home',
    viewer,
    `<a class="back-link" href="${page('home')}">${icon('arrow-left', 'icon icon--sm')}Routes</a>
  <div class="route-head"><div><h1>${route.name}</h1><p class="route-head__meta">${routeMeta(route)} · ${workCount(route)} Work segments</p><p>${route.description}</p></div>
  <a class="btn btn--primary btn--xl" href="${page('setup')}">${icon('play')}Ride this route</a></div>
  <section class="panel" style="margin-top: var(--space-8)" aria-labelledby="profile-h"><div class="panel__head"><h2 id="profile-h" class="panel__label">Target resistance, segment by segment</h2>${legend()}</div>${profile(route, { large: true })}</section>
  <div class="route-columns">
    <section aria-labelledby="best-h"><h2 id="best-h">Your best</h2>${yours}</section>
    <section aria-labelledby="board-h"><div class="cluster cluster--between"><h2 id="board-h">Leaderboard</h2><span class="text-caption">Best work energy · this device</span></div><div style="margin-top: var(--space-4)">${error ? '' : leaderboardList(routeId, viewer, riders)}</div></section>
  </div>`,
  )
}

const route = {
  id: 'route', kind: 'page', title: 'Route details', route: '/routes/:id', requirements: ['L2-004', 'L2-005', 'L2-006', 'L2-015', 'L2-017', 'L2-031'],
  states: {
    default: () => ({
      desc: "Pyramid 30 for Quinn: full profile, Quinn's best and rides, and the leaderboard with Quinn 2nd of 4.",
      body: routeBody('pyramid-30', 'quinn'),
      notes: [{ at: 'top: 32rem; right: 1rem;', text: 'Work energy counts Work segments only (L2-015). The ride of 10 May ended early, so it is drawn hollow and can never be the best.' }],
    }),
    loading: () => ({
      desc: 'Profile drawn at once; best, rides and leaderboard as skeletons.',
      body: shell('home', 'quinn', `<a class="back-link" href="${page('home')}">${icon('arrow-left', 'icon icon--sm')}Routes</a>
  <div class="route-head"><div><h1>Pyramid 30</h1><p class="route-head__meta">${routeMeta(PYRAMID)} · ${workCount(PYRAMID)} Work segments</p><p>${PYRAMID.description}</p></div><a class="btn btn--primary btn--xl" href="${page('setup')}">${icon('play')}Ride this route</a></div>
  <section class="panel" style="margin-top: var(--space-8)" aria-labelledby="profile-h"><div class="panel__head"><h2 id="profile-h" class="panel__label">Target resistance, segment by segment</h2>${legend()}</div>${profile(PYRAMID, { large: true })}</section>
  <div class="route-columns" aria-busy="true"><section><h2>Your best</h2>${sk('skeleton--title', 'height:3.5rem;width:12rem;margin-top:var(--space-4)')}${sk('skeleton--rect', 'height:7rem;margin-top:var(--space-6)')}</section>
  <section><h2>Leaderboard</h2>${Array.from({ length: 4 }, () => sk('skeleton--rect', 'height:3.75rem;margin-top:var(--space-3)')).join('')}</section></div>`),
    }),
    empty: () => ({
      desc: 'Long Climb 45: no one has finished it, so there is no best and no leaderboard yet.',
      body: routeBody('long-climb-45', 'quinn'),
    }),
    error: () => ({
      desc: "Quinn's rides and the leaderboard failed to load; the route can still be ridden.",
      body: routeBody('pyramid-30', 'quinn', { error: true }),
    }),
    'not-ridden': () => ({
      desc: 'Sprint Sixes 25: Dev and Sam have bests, Quinn has never finished it.',
      body: routeBody('sprint-25', 'quinn'),
    }),
    'first-place': () => ({
      desc: 'Maya viewing Pyramid 30, where she holds first place.',
      body: routeBody('pyramid-30', 'maya'),
    }),
    long: () => ({
      desc: 'Eight riders on the leaderboard, with Lena ranked above Quinn on a tie because she set it first.',
      body: routeBody('pyramid-30', 'quinn', { riders: EVERYONE }),
      notes: [{ at: 'bottom: 5rem; right: 1rem;', text: 'Lena and Quinn both have 182.0 kJ. Lena set hers on 2 May, Quinn on 3 May, so Lena ranks first (L2-031 AC3).' }],
    }),
  },
}

/* ---------- Ride setup ---------------------------------------------------------------- */

function setupBody({ bike = 'connected', playlist = 6, offline = false, alertHtml = '', unsupported = false, busy = false } = {}) {
  const bikePanel = unsupported
    ? `<section class="panel panel--dark" aria-labelledby="bike-h"><h2 id="bike-h" class="panel__label">Bike</h2><p style="margin-top: var(--space-2)">Quest needs Chrome or Edge to connect to your bike. Open Quest in one of them to ride.</p></section>`
    : bike === 'connected'
      ? `<section class="panel panel--dark" aria-labelledby="bike-h"><h2 id="bike-h" class="panel__label">Bike</h2><div class="bike-status" style="margin-top: var(--space-3)"><span class="bike-status__icon">${icon('bluetooth')}</span><div><p class="bike-status__name">${BIKE}</p><p class="bike-status__meta">Connected</p></div><div class="bike-status__resistance"><span class="num">4</span><span class="bike-status__meta">Resistance</span></div></div></section>`
      : `<section class="panel panel--dark" aria-labelledby="bike-h"><h2 id="bike-h" class="panel__label">Bike</h2><p style="font: var(--text-h4); margin-block: var(--space-2) var(--space-4)">Connect your bike to set the resistance as you ride.</p>
      <a class="btn btn--primary btn--lg btn--block" href="${dialog('connect-bike')}"${bike === 'connecting' ? ' aria-busy="true"' : ''}>${icon('bluetooth')}${bike === 'connecting' ? 'Connecting…' : 'Connect your bike'}</a></section>`
  const playlistPanel = `<section class="panel" aria-labelledby="pl-h"><div class="panel__head"><h2 id="pl-h" class="panel__label">Playlist</h2><a class="link-action" href="${page('playlist')}">Edit<span class="visually-hidden"> playlist</span></a></div>
  ${playlist ? `<p class="cluster">${icon('playlist')}Your playlist: ${playlist} videos</p>` : `<p class="note-inline">${icon('playlist')}No videos. Add some to watch while you ride.</p>`}
  ${offline && playlist ? `<p class="note-inline" style="margin-top: var(--space-2)">${icon('wifi-off')}The player needs a network. You can still ride.</p>` : ''}</section>`
  const canStart = bike === 'connected' && !unsupported
  return shell(
    'home',
    'quinn',
    `<a class="back-link" href="${page('route')}">${icon('arrow-left', 'icon icon--sm')}Pyramid 30</a>
  <h1 class="page__title">Ready to ride</h1>
  ${alertHtml}
  <div class="setup">
    <section class="setup__scenery" aria-labelledby="sc-h"><div class="scenery-hero"><img src="${img('scenery/lakeside.jpg')}" alt="Lakeside Park: a path under willows beside the lake."><div class="scenery-hero__bar"><div><small id="sc-h">Scenery</small><strong>Lakeside Park</strong></div><a class="btn btn--on-dark" href="${page('scenery')}">Change<span class="visually-hidden"> scenery</span></a></div></div></section>
    <div class="setup__pair">
      <section class="panel" aria-labelledby="rt-h"><div class="panel__head"><h2 id="rt-h" class="panel__label">Route</h2><a class="link-action" href="${page('home')}">Change<span class="visually-hidden"> route</span></a></div><p class="route-card__name">Pyramid 30</p><p class="route-card__meta">${routeMeta(PYRAMID)}</p><div style="margin-top: var(--space-6)">${profile(PYRAMID)}</div></section>
      <section class="panel" aria-labelledby="lk-h"><div class="panel__head"><h2 id="lk-h" class="panel__label">Look</h2><a class="link-action" href="${page('look')}">Change<span class="visually-hidden"> look</span></a></div><div style="max-width: 11rem; margin-inline: auto">${figure('tall-muscular-red', false)}</div><p class="text-muted" style="margin-top: var(--space-2)">${lookName(LOOKS[0])}</p></section>
    </div>
    <div class="setup__side">
      ${bikePanel}
      ${playlistPanel}
      <div class="start">${
        canStart
          ? `<a class="btn btn--primary btn--xl btn--block" href="${page('ride')}">${icon('play')}Start ride</a><p class="start__why">Pyramid 30 · Lakeside Park · 30 min</p>`
          : `<button class="btn btn--primary btn--xl btn--block" type="button" disabled aria-describedby="why">${icon('play')}Start ride</button><p class="start__why" id="why">${unsupported ? 'Riding needs Chrome or Edge' : 'Connect your bike to start'}</p>`
      }</div>
    </div>
  </div>`,
  ) + (busy ? '' : '')
}

const setup = {
  id: 'setup', kind: 'page', title: 'Ride setup', route: '/routes/:id/ride', requirements: ['L2-001', 'L2-007', 'L2-011', 'L2-018', 'L2-022', 'L2-023'],
  not_applicable: { empty: 'Setup always has a route, a scenery and a look; the empty playlist is its own state, empty-playlist.' },
  states: {
    default: () => ({
      desc: 'Everything settled: bike connected and reporting resistance, Lakeside Park, Quinn\'s look, 6 videos, Start ride enabled.',
      body: setupBody(),
    }),
    disconnected: () => ({
      desc: 'No bike yet: Connect your bike, and Start ride disabled with the reason.',
      body: setupBody({ bike: 'none' }),
      notes: [{ at: 'top: 12rem; right: 1rem;', text: 'Start ride stays visible but disabled, and says why, until the link state ble is connected (L2-011 AC1).' }],
    }),
    connecting: () => ({
      desc: 'The bike is connecting after it was picked; the button shows it is busy.',
      body: setupBody({ bike: 'connecting' }),
    }),
    loading: () => ({
      desc: "Setup while the rider's last scenery and look are read from the device.",
      body: shell('home', 'quinn', `<a class="back-link" href="${page('route')}">${icon('arrow-left', 'icon icon--sm')}Pyramid 30</a><h1 class="page__title">Ready to ride</h1>
  <div class="setup" aria-busy="true"><div class="setup__scenery">${sk('skeleton--rect', 'aspect-ratio:16/9;width:100%')}</div><div class="setup__pair">${sk('skeleton--rect', 'height:14rem')}${sk('skeleton--rect', 'height:14rem')}</div><div class="setup__side">${sk('skeleton--rect', 'height:10rem')}${sk('skeleton--rect', 'height:6rem')}</div></div>`),
    }),
    error: () => ({
      desc: "The rider's saved choices could not be read; Quest falls back to the first scenery and look.",
      body: setupBody({ bike: 'none', alertHtml: `<div style="margin-top: var(--space-4)">${alert('warning', "Your saved choices couldn't be loaded", 'Quest picked Lakeside Park and the first look for this ride. Change them if you like.')}</div>` }),
    }),
    offline: () => ({
      desc: 'No network: the playlist panel says the player needs one, and the ride can still start.',
      body: setupBody({ offline: true }),
    }),
    'empty-playlist': () => ({
      desc: 'Quinn has no videos: the playlist panel invites adding some.',
      body: setupBody({ playlist: 0 }),
    }),
    unsupported: () => ({
      desc: 'Opened in a browser without Web Bluetooth: no Connect button, Start disabled.',
      body: setupBody({ unsupported: true, bike: 'none' }),
    }),
  },
}

/* ---------- Choose a scenery / your look ----------------------------------------------- */

function pickerShell(title, lede, back, inner, doneText) {
  return shell(
    'home',
    'quinn',
    `<a class="back-link" href="${page('setup')}">${icon('arrow-left', 'icon icon--sm')}${back}</a>
  <h1 class="page__title">${title}</h1><p class="page__lede">${lede}</p>
  ${inner}
  ${doneText ? `<div class="choice-bar"><p class="text-muted" role="status">${doneText}</p><a class="btn btn--primary btn--lg" href="${page('setup')}">Done</a></div>` : ''}`,
  )
}

const scenery = {
  id: 'scenery', kind: 'page', title: 'Choose a scenery', route: '/ride/scenery', requirements: ['L2-007', 'L2-008'],
  not_applicable: { empty: 'Sceneries ship with the app; there is always at least one.' },
  states: {
    default: () => ({
      desc: 'A gallery of six sceneries with Lakeside Park chosen.',
      body: pickerShell(
        'Choose a scenery',
        "Scenery doesn't change your workout. Pyramid 30 is 30 min and 3 laps wherever you ride it.",
        'Ride setup',
        `<fieldset class="option-grid"><legend class="visually-hidden">Scenery</legend>${SCENERIES.map(
          (s, i) => `<label class="option"><input type="radio" name="scenery" value="${s.id}"${i === 0 ? ' checked' : ''}><span class="option__media"><img src="${img(`scenery/${s.id}.jpg`)}" alt=""></span><span class="option__body"><span><span class="option__title">${s.name}</span><br><span class="option__text">${s.place}</span></span><span class="option__check" aria-hidden="true">${icon('check')}</span></span></label>`,
        ).join('')}</fieldset>`,
        'Lakeside Park chosen. Remembered for your next ride.',
      ),
      notes: [{ at: 'top: 12rem; right: 1rem;', text: 'Every scenery loops, so any route length fits (L2-008). The choice is kept for Quinn only.' }],
    }),
    loading: () => ({
      desc: 'Scenery tiles as skeletons while previews decode.',
      body: pickerShell('Choose a scenery', "Scenery doesn't change your workout. Pyramid 30 is 30 min and 3 laps wherever you ride it.", 'Ride setup', `<div class="option-grid" aria-busy="true">${SCENERIES.map(() => `<div class="option">${sk('skeleton--rect', 'aspect-ratio:16/10;border-radius:0')}<span class="option__body">${sk('skeleton--text', 'width:60%')}</span></div>`).join('')}</div>`),
    }),
    error: () => ({
      desc: 'Scenery previews could not be loaded.',
      body: pickerShell('Choose a scenery', "Scenery doesn't change your workout.", 'Ride setup', `<div class="empty empty--error"><div class="empty__icon">${icon('image', 'icon icon--lg')}</div><p class="empty__title">The sceneries couldn't be loaded</p><p class="empty__text">Your ride keeps Lakeside Park. Try again, or go back and start riding.</p><div class="empty__actions"><button class="btn btn--primary" type="button">${icon('refresh')}Try again</button><a class="btn" href="${page('setup')}">Back to ride setup</a></div></div>`),
    }),
  },
}

const look = {
  id: 'look', kind: 'page', title: 'Choose your look', route: '/ride/look', requirements: ['L2-018'],
  not_applicable: { empty: 'Looks ship with the app; there is always a set to choose from.' },
  states: {
    default: () => ({
      desc: 'Eight riders differing in build, height, helmet and kit, with the chosen one marked.',
      body: pickerShell(
        'Choose your look',
        'How your rider looks on screen. It never changes the ride: the resistance, power and bests are the same for every look.',
        'Ride setup',
        `<fieldset class="option-grid"><legend class="visually-hidden">Look</legend>${LOOKS.map(
          (l, i) => `<label class="option option--look"><input type="radio" name="look" value="${l.id}" aria-label="${esc(lookName(l))}"${i === 0 ? ' checked' : ''}><span class="option__media">${figure(l.id, false)}</span><span class="option__body"><span class="option__text">${esc(lookName(l))}</span><span class="option__check" aria-hidden="true">${icon('check')}</span></span></label>`,
        ).join('')}</fieldset>`,
        'Tall, muscular, red helmet, charcoal kit. Saved for Quinn.',
      ),
      notes: [{ at: 'top: 12rem; right: 1rem;', text: 'The chosen rider turns slightly when picked; under reduced motion it does not move (L2-020).' }],
    }),
    loading: () => ({
      desc: 'Look tiles as skeletons.',
      body: pickerShell('Choose your look', 'How your rider looks on screen. It never changes the ride.', 'Ride setup', `<div class="option-grid" aria-busy="true">${LOOKS.map(() => `<div class="option">${sk('skeleton--rect', 'aspect-ratio:4/3;border-radius:0')}<span class="option__body">${sk('skeleton--text', 'width:80%')}</span></div>`).join('')}</div>`),
    }),
    error: () => ({
      desc: 'Saving the look failed; the previous look stays.',
      body: pickerShell(
        'Choose your look',
        'How your rider looks on screen. It never changes the ride.',
        'Ride setup',
        `<div style="margin-top: var(--space-6)">${alert('danger', "Your look couldn't be saved", 'This ride uses it anyway. Quest tries to save it again when you start.', '<button type="button">Try again</button>')}</div><fieldset class="option-grid"><legend class="visually-hidden">Look</legend>${LOOKS.map((l, i) => `<label class="option option--look"><input type="radio" name="look" value="${l.id}" aria-label="${esc(lookName(l))}"${i === 2 ? ' checked' : ''}><span class="option__media">${figure(l.id, false)}</span><span class="option__body"><span class="option__text">${esc(lookName(l))}</span><span class="option__check" aria-hidden="true">${icon('check')}</span></span></label>`).join('')}</fieldset>`,
        'Short, muscular, yellow helmet, blue kit. Not saved yet.',
      ),
    }),
  },
}

/* ---------- Playlist ------------------------------------------------------------------ */

function videoRow(v, i, n, { offline = false, dragging = false } = {}) {
  const thumb = offline || !v.thumb ? icon('video', 'icon icon--lg') : `<img src="${img(`video/${v.thumb}.jpg`)}" alt="">`
  const title = offline ? esc(v.url.replace('https://', '')) : esc(v.title)
  return `<li class="video-row"${dragging ? ' data-state="dragging"' : ''}>
  <button class="video-row__handle" type="button" aria-label="Drag to reorder ${title}">${icon('grip')}</button>
  <span class="video-row__thumb">${thumb}${offline ? '' : `<span class="video-row__length">${v.length}</span>`}</span>
  <div><p class="video-row__title">${title}</p><p class="video-row__meta">${offline ? 'Title shows when online' : esc(v.channel)}</p></div>
  <div class="video-row__actions"><button class="btn btn--ghost btn--icon" type="button" aria-label="Move ${title} up"${i === 0 ? ' disabled' : ''}>${icon('arrow-up')}</button><button class="btn btn--ghost btn--icon" type="button" aria-label="Move ${title} down"${i === n - 1 ? ' disabled' : ''}>${icon('arrow-down')}</button><button class="btn btn--ghost btn--icon" type="button" aria-label="Remove ${title}">${icon('trash')}</button></div>
</li>`
}

function playlistBody({ videos = VIDEOS, value = '', error = '', busy = false, offline = false, list, toasts = '', alertHtml = '', dragging = -1 } = {}) {
  const n = videos.length
  const body = list ?? (n ? `<ol class="videos" aria-label="Videos in play order">${videos.map((v, i) => videoRow(v, i, n, { offline, dragging: i === dragging })).join('')}</ol>` : `<div class="empty panel"><div class="empty__icon">${icon('playlist', 'icon icon--lg')}</div><p class="empty__title">Your playlist is empty.</p><p class="empty__text">Paste a YouTube link to add a video. It plays in a small window while you ride.</p></div>`)
  return shell(
    'playlist',
    'quinn',
    `<h1 class="page__title">Quinn's playlist</h1>
  <p class="page__lede">${n ? `${n} videos · plays in this order during your rides. Saved on this device.` : 'Videos you add here play in order during your rides. Saved on this device.'}</p>
  <div class="playlist">
    ${alertHtml}
    <form class="add-video" novalidate>
      <label class="field__label" for="link">Paste a YouTube video or playlist link</label>
      <div class="add-video__row"><input class="input" id="link" type="url" inputmode="url" autocomplete="off" value="${esc(value)}"${error ? ' aria-invalid="true" aria-describedby="link-error"' : ' aria-describedby="link-help"'}${busy ? ' readonly' : ''}><button class="btn btn--primary" type="submit"${busy ? ' aria-busy="true"' : ''}>${icon('plus')}Add</button></div>
      ${error ? `<p class="field__error" id="link-error">${error} Nothing was added.</p>` : `<p class="field__help" id="link-help">A playlist link adds all its videos to the end, in order.</p>`}
    </form>
    ${body}
  </div>`,
    { toasts },
  )
}

const longList = Array.from({ length: 18 }, (_, i) => {
  const v = VIDEOS[i % VIDEOS.length]
  return { ...v, title: i < 6 ? v.title : `${v.title} · part ${Math.floor(i / 6) + 1}` }
})

const playlist = {
  id: 'playlist', kind: 'page', title: 'Playlist', route: '/playlist', requirements: ['L2-022', 'L2-030'],
  states: {
    default: () => ({
      desc: "Quinn's six videos in play order with reorder and remove on each row.",
      body: playlistBody(),
      notes: [{ at: 'top: 6rem; right: 1rem;', text: 'Works with no bike connected and never asks for one (L2-022 AC1). Drag the handle or use Move up / Move down; every change saves at once.' }],
    }),
    loading: () => ({
      desc: 'Rows as skeletons while the playlist is read from the device.',
      body: playlistBody({ list: `<ol class="videos" aria-busy="true" aria-label="Videos in play order">${Array.from({ length: 4 }, () => `<li class="video-row">${sk('skeleton--rect', 'width:2.75rem;height:2.75rem')}${sk('skeleton--rect', 'width:6.5rem;aspect-ratio:16/9')}<div>${sk('skeleton--text', 'width:70%')}${sk('skeleton--text', 'width:40%')}</div><span></span></li>`).join('')}</ol>` }),
    }),
    empty: () => ({
      desc: 'No videos yet: one field to paste a link.',
      body: playlistBody({ videos: [] }),
    }),
    error: () => ({
      desc: 'The playlist could not be read from device storage.',
      body: playlistBody({ list: `<div class="empty empty--error panel"><div class="empty__icon">${icon('database', 'icon icon--lg')}</div><p class="empty__title">Your playlist couldn't be loaded</p><p class="empty__text">It is still on this device. Try again; your rides are not affected.</p><div class="empty__actions"><button class="btn btn--primary" type="button">${icon('refresh')}Try again</button></div></div>` }),
    }),
    invalid: () => ({
      desc: 'A Vimeo link was refused: not a YouTube link.',
      body: playlistBody({ value: 'https://vimeo.com/76979871', error: "That isn't a YouTube link." }),
    }),
    'invalid-video': () => ({
      desc: 'A YouTube link whose video ID is not 11 characters was refused.',
      body: playlistBody({ value: 'https://www.youtube.com/watch?v=Hq7Lb2', error: "We couldn't find a video in that link." }),
    }),
    submitting: () => ({
      desc: 'A playlist link is being added; the field is read-only and Add is busy.',
      body: playlistBody({ value: 'https://www.youtube.com/playlist?list=PLx9cQ2rVb7kE3', busy: true }),
    }),
    long: () => ({
      desc: 'Eighteen videos; the list scrolls with the page.',
      body: playlistBody({ videos: longList }),
    }),
    offline: () => ({
      desc: 'No network: titles and thumbnails cannot load, so each row shows its link.',
      body: playlistBody({ offline: true, alertHtml: alert('info', 'Connect to the internet to see video titles.', 'Your playlist is saved; you can still reorder and remove videos.', '', 'wifi-off') }),
    }),
    reorder: () => ({
      desc: 'The third video is being dragged to a new place.',
      body: playlistBody({ dragging: 2 }),
      notes: [{ at: 'top: 22rem; right: 1rem;', text: 'While dragging, the row lifts and the others make room; Escape puts it back. The keyboard and touch path is Move up / Move down.' }],
    }),
    edge: () => ({
      desc: 'A title holding markup is shown as text; a very long title wraps to two lines.',
      body: playlistBody({
        videos: [
          { ...VIDEOS[0], title: '<script>alert("hi")</script> Mega Spin Mix', channel: '<i>Club</i> Night' },
          { ...VIDEOS[2], title: 'The complete and unabridged history of every mountain stage of the Grand Tours from 1903 to the present day, with commentary' },
          VIDEOS[4],
        ],
      }),
      notes: [{ at: 'top: 22rem; right: 1rem;', text: 'Titles and channels come from YouTube and are always text, never HTML (L2-022 AC5).' }],
    }),
  },
}

/* ---------- Ride summary ---------------------------------------------------------------- */

function powerChart() {
  const segs = timeline(PYRAMID)
  const total = routeSeconds(PYRAMID)
  const w = 600
  const h = 160
  const x = (t) => (t / total) * w
  const watts = (s) => ({ 'warm-up': 140, work: s.target * 13, recovery: 120, 'cool-down': 110 })[s.kind]
  let d = ''
  segs.forEach((s) => {
    const y = h - (watts(s) / 420) * h
    const wobble = s.kind === 'work' ? 10 : 4
    d += `${d ? 'L' : 'M'}${x(s.start).toFixed(1)},${(y + wobble).toFixed(1)} L${x(s.start + s.sec * 0.5).toFixed(1)},${(y - wobble).toFixed(1)} L${x(s.start + s.sec).toFixed(1)},${y.toFixed(1)} `
  })
  return `<figure class="power-chart">
  <svg class="power-chart__plot" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Power across the ride: about 140 W in the warm-up, rising to 260 to 310 W in each Work segment and falling to about 120 W in each recovery.">
  ${segs.map((s) => `<rect class="power-chart__band" data-kind="${s.kind}" x="${x(s.start).toFixed(1)}" y="0" width="${x(s.sec).toFixed(1)}" height="${h}"/>`).join('')}
  <path class="power-chart__line" d="${d}" vector-effect="non-scaling-stroke"/>
  </svg>
  <figcaption class="power-chart__axis" aria-hidden="true">${[0, 600, 1200, 1800].map((t) => `<span>${clock(t)}</span>`).join('')}</figcaption>
</figure>`
}

function confetti() {
  const colours = ['var(--palette-ink-900)', 'var(--palette-white)', 'var(--color-segment-work)', 'var(--color-segment-recovery)', 'var(--color-segment-warm-up)']
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--c:${colours[i % 5]};--r:${(i * 47) % 180}deg;--d:${(i % 7) * 60}ms;--y:${10 + ((i * 13) % 18)}rem;--dx:${((i % 5) - 2) * 1.5}rem"></i>`).join('')}</div>`
}

function summaryBody({ kicker, title, line, work, best = false, place = '', stats, scenery = 'coast', date, intensity = 'Intensity 5', back = false, early = false, routeName = 'Pyramid 30' }) {
  return shell(
    back ? 'history' : 'home',
    'quinn',
    `${back ? `<a class="back-link" href="${page('history')}">${icon('arrow-left', 'icon icon--sm')}Ride history</a>` : ''}
  <section class="summary-hero${best ? ' summary-hero--best' : ''}" style="margin-top: var(--space-4)" aria-labelledby="sum-h">
    ${best ? confetti() : `<img class="summary-hero__photo" src="${img(`scenery/${scenery}.jpg`)}" alt="">`}
    <p class="summary-hero__kicker">${kicker}</p>
    <h1 id="sum-h">${title}</h1>
    <p class="summary-hero__line">${line}</p>
    ${place ? `<p class="summary-hero__place">${icon('trophy')}${place}</p>` : ''}
    <p class="summary-hero__work"><span class="num">${work}</span><span class="unit">kJ work energy</span></p>
    ${early ? `<p class="tag tag--early" style="color: inherit">Ended early · not counted for your best</p>` : ''}
  </section>
  <dl class="stat-grid">${stats.map(([k, v, small]) => `<div class="stat-tile"><dt>${k}</dt><dd>${v}${small ? `<small>${small}</small>` : ''}</dd></div>`).join('')}</dl>
  <section class="panel" style="margin-top: var(--space-6)" aria-labelledby="pw-h"><div class="panel__head"><h2 id="pw-h" class="panel__label">Power across the ride</h2>${legend()}</div>${powerChart()}</section>
  <p class="text-muted" style="margin-top: var(--space-4)">${routeName} · ${SCENERIES.find((s) => s.id === scenery).name} · ${intensity} · ${date}</p>
  <div class="actions-bar">${
    back
      ? `<a class="btn btn--primary btn--lg" href="${page('history')}">Back to ride history</a><a class="btn btn--lg" href="${page('route')}">See leaderboard</a>`
      : `<a class="btn btn--primary btn--lg" href="${page('home')}">Done</a><a class="btn btn--lg" href="${page('route')}">${icon('trophy')}See leaderboard</a><a class="btn btn--lg" href="${page('setup')}">${icon('refresh')}Ride again</a>`
  }</div>`,
  )
}

const fullStats = (out, avg = 161, max = 412) => [
  ['Output', `${out}<span class="unit">kJ</span>`],
  ['Duration', '30:00'],
  ['Laps', '3 of 3'],
  ['Average power', `${avg}<span class="unit">W</span>`],
  ['Max power', `${max}<span class="unit">W</span>`],
  ['Average cadence', '84<span class="unit">rpm</span>'],
  ['Max cadence', '118<span class="unit">rpm</span>'],
]

const summary = {
  id: 'summary', kind: 'page', title: 'Ride summary', route: '/rides/:id', requirements: ['L2-013', 'L2-014', 'L2-015', 'L2-025', 'L2-031'],
  not_applicable: { empty: 'A summary exists only for a recorded ride; there is no empty summary.' },
  states: {
    default: () => ({
      desc: 'A finished ride that did not beat the best: how close it came, the numbers and the power chart.',
      body: summaryBody({ kicker: 'Pyramid 30 · finished', title: 'Ride complete', line: '2.9 kJ off your best of 182.0 kJ, set on 3 May.', work: '179.1', stats: fullStats('290.1'), date: 'Tue 13 May 2025, 07:08' }),
    }),
    'new-best': () => ({
      desc: 'A new personal best: lime hero with a short celebration, then the numbers.',
      body: summaryBody({ kicker: 'Pyramid 30 · finished', title: 'New personal best!', line: '6.4 kJ more than your best of 3 May.', work: '188.4', best: true, stats: fullStats('305.2', 170, 431), scenery: 'lakeside', date: 'Wed 14 May 2025, 07:10', intensity: 'Intensity 5 → 7 at 12:30' }),
      notes: [{ at: 'top: 6rem; right: 1rem;', text: 'Confetti falls once over 1.2 s; under reduced motion the hero only fades in (L2-020). The intensity change is recorded with its time (L2-025).' }],
    }),
    'moved-up': () => ({
      desc: "A new best that moves Quinn to 1st on the route's leaderboard.",
      body: summaryBody({ kicker: 'Pyramid 30 · finished', title: 'New personal best!', line: '16.2 kJ more than your best of 3 May.', work: '198.2', best: true, place: "You're now 1st on Pyramid 30", stats: fullStats('321.1', 178, 455), scenery: 'lakeside', date: 'Wed 14 May 2025, 07:10', intensity: 'Intensity 7' }),
    }),
    'first-ride': () => ({
      desc: 'The first finished ride on a route is automatically the best.',
      body: summaryBody({ kicker: 'Sprint Sixes 25 · finished', title: 'New personal best!', line: 'Your first ride on Sprint Sixes 25 sets the mark to beat. You are 1st of 3 on this route.', work: '124.7', best: true, routeName: 'Sprint Sixes 25', stats: fullStats('202.0', 150, 498), scenery: 'lakeside', date: 'Wed 14 May 2025, 07:10' }),
    }),
    'ended-early': () => ({
      desc: 'A ride ended early: saved as recorded, marked, and not counted for the best.',
      body: summaryBody({ kicker: 'Pyramid 30 · ended early at 17:42', title: 'Ride saved', line: 'A ride ended early is kept, but it can never become your best.', work: '96.3', early: true, stats: [['Output', '141.2<span class="unit">kJ</span>'], ['Duration', '17:42', 'of 30:00'], ['Laps', '1 of 3'], ['Average power', '133<span class="unit">W</span>'], ['Max power', '377<span class="unit">W</span>'], ['Average cadence', '79<span class="unit">rpm</span>'], ['Max cadence', '109<span class="unit">rpm</span>']], scenery: 'lakeside', date: 'Sat 10 May 2025, 07:30' }),
    }),
    loading: () => ({
      desc: 'The summary while the ride record is read.',
      body: shell('home', 'quinn', `<div class="summary-hero" style="margin-top: var(--space-4)" aria-busy="true"><p class="summary-hero__kicker">Pyramid 30</p><h1>Ride complete</h1>${sk('skeleton--title', 'height:7rem;width:16rem;margin-top:var(--space-8)')}</div><div class="stat-grid">${Array.from({ length: 7 }, () => sk('skeleton--rect', 'height:5.5rem')).join('')}</div>`),
    }),
    error: () => ({
      desc: 'The ride record could not be read.',
      body: shell('history', 'quinn', `<a class="back-link" href="${page('history')}">${icon('arrow-left', 'icon icon--sm')}Ride history</a><h1 class="page__title">Ride summary</h1><div class="empty empty--error"><div class="empty__icon">${icon('database', 'icon icon--lg')}</div><p class="empty__title">This ride couldn't be loaded</p><p class="empty__text">It is still saved on this device. Try again, or go back to your ride history.</p><div class="empty__actions"><button class="btn btn--primary" type="button">${icon('refresh')}Try again</button><a class="btn" href="${page('history')}">Ride history</a></div></div>`),
    }),
    'read-only': () => ({
      desc: 'A past ride opened from ride history: the same summary with a way back.',
      body: summaryBody({ kicker: 'Pyramid 30 · Sat 3 May', title: 'Personal best', line: 'Your best on Pyramid 30, and 2nd of 4 on this device.', work: '182.0', stats: fullStats('294.8', 164, 420), scenery: 'lakeside', date: 'Sat 3 May 2025, 08:02', intensity: 'Intensity 5 → 7 at 12:30', back: true }),
    }),
  },
}

/* ---------- Ride history -------------------------------------------------------------------- */

const currentBests = new Set(ROUTES.map((r) => bestFor('quinn', r.id)?.id).filter(Boolean))

function historyRow(r) {
  const rt = routeById(r.route)
  return `<li><a class="history-row" href="${page('summary', 'read-only')}"><div><p class="history-row__route">${rt.name}${currentBests.has(r.id) ? `<span class="tag tag--pb">${icon('star')}PB</span>` : ''}${r.endedEarly ? '<span class="tag tag--early">Ended early</span>' : ''}</p><p class="history-row__when">${when(r.date)}</p></div>
  <dl class="history-row__numbers"><div class="history-row__duration"><dt>Duration</dt><dd>${clock(r.durationSec)}</dd></div><div><dt>Output</dt><dd>${kj(r.outputKJ)}<span class="unit">kJ</span></dd></div><div><dt>Work energy</dt><dd>${kj(r.workKJ)}<span class="unit">kJ</span></dd></div></dl></a></li>`
}

function historyBody(rides, { filter = 'all', inner, lede } = {}) {
  const chips = [['all', 'All routes'], ...ROUTES.map((r) => [r.id, r.name])]
    .map(([id, name]) => `<button class="chip" type="button" aria-pressed="${filter === id}">${name}</button>`)
    .join('')
  return shell(
    'history',
    'quinn',
    `<h1 class="page__title">Ride history</h1><p class="page__lede">${lede ?? `Quinn's rides on this device, newest first. ${rides.length} rides.`}</p>
  <div class="history-filter" role="group" aria-label="Filter by route">${chips}</div>
  ${inner ?? `<ol class="history">${rides.map(historyRow).join('')}</ol>`}`,
  )
}

const quinnRides = () => ridesFor('quinn').slice().reverse()
function olderRides() {
  const list = []
  const routes = ['pyramid-30', 'tabata-20', 'threshold-40', 'pyramid-30', 'sprint-25']
  for (let i = 0; i < 21; i++) {
    const d = new Date(Date.UTC(2025, 3, 6 - i * 2, 7, 10))
    const rt = routeById(routes[i % 5])
    const w = { 'pyramid-30': 150, 'tabata-20': 98, 'threshold-40': 205, 'sprint-25': 104 }[rt.id] - i * 0.9
    list.push({ id: `o${i}`, route: rt.id, date: d.toISOString().slice(0, 16), workKJ: w, outputKJ: w * 1.62, durationSec: routeSeconds(rt), endedEarly: i === 7 })
  }
  return list
}

const history = {
  id: 'history', kind: 'page', title: 'Ride history', route: '/history', requirements: ['L2-014', 'L2-015', 'L2-030'],
  states: {
    default: () => ({
      desc: "Quinn's nine rides, newest first, with PB and Ended early tags.",
      body: historyBody(quinnRides()),
      notes: [{ at: 'top: 6rem; right: 1rem;', text: "Only the current rider's rides are listed (L2-014 AC3). PB marks each route's current best." }],
    }),
    loading: () => ({
      desc: 'Rows as skeletons while rides are read.',
      body: historyBody([], { lede: "Quinn's rides on this device, newest first.", inner: `<ol class="history" aria-busy="true">${Array.from({ length: 5 }, () => `<li><div class="history-row"><div>${sk('skeleton--text', 'width:9rem')}${sk('skeleton--text', 'width:6rem')}</div>${sk('skeleton--text', 'width:10rem')}</div></li>`).join('')}</ol>` }),
    }),
    empty: () => ({
      desc: 'No rides yet for this rider.',
      body: historyBody([], { lede: "Quinn's rides on this device, newest first.", inner: `<div class="empty panel" style="margin-top: var(--space-4)"><div class="empty__icon">${icon('bike', 'icon icon--lg')}</div><p class="empty__title">No rides yet.</p><p class="empty__text">Pick a route to start. Every ride you finish is kept here, on this device.</p><div class="empty__actions"><a class="btn btn--primary" href="${page('home')}">Choose a route</a></div></div>` }),
    }),
    error: () => ({
      desc: 'Rides could not be read from device storage.',
      body: historyBody([], { lede: "Quinn's rides on this device, newest first.", inner: `<div class="empty empty--error panel" style="margin-top: var(--space-4)"><div class="empty__icon">${icon('database', 'icon icon--lg')}</div><p class="empty__title">Your rides couldn't be loaded</p><p class="empty__text">They are still on this device. Try again in a moment.</p><div class="empty__actions"><button class="btn btn--primary" type="button">${icon('refresh')}Try again</button></div></div>` }),
    }),
    'no-results': () => ({
      desc: 'Filtered to Long Climb 45, which Quinn has never ridden.',
      body: historyBody([], { filter: 'long-climb-45', lede: "Quinn's rides on this device, newest first. 9 rides.", inner: `<div class="empty empty--compact panel" style="margin-top: var(--space-4)"><div class="empty__icon">${icon('mountain', 'icon icon--lg')}</div><p class="empty__title">No rides on Long Climb 45 yet.</p><div class="empty__actions"><button class="btn" type="button">Show all routes</button><a class="btn btn--primary" href="${page('route')}">Ride Long Climb 45</a></div></div>` }),
    }),
    long: () => ({
      desc: 'Thirty rides with more to load at the end.',
      body: historyBody([...quinnRides(), ...olderRides()], { lede: "Quinn's rides on this device, newest first. Showing 30 of 64 rides." }).replace('</ol>', `</ol><div class="cluster" style="justify-content: center; margin-top: var(--space-6)"><button class="btn" type="button">Show older rides</button></div>`),
    }),
  },
}

/* ---------- Unsupported browser and not found ----------------------------------------------------- */

const unsupported = {
  id: 'unsupported', kind: 'page', title: 'Unsupported browser', route: '/', requirements: ['L2-001', 'L2-022'],
  not_applicable: {
    loading: 'Shown at once from a feature check; there is nothing to load.',
    empty: 'A message, not a collection.',
    error: 'This page is itself the error for a browser without Web Bluetooth.',
  },
  states: {
    default: () => ({
      desc: 'Routes in a browser without Web Bluetooth: a persistent banner says Quest needs Chrome or Edge, and browsing still works.',
      body: homeBody('quinn', {
        banner: `<div class="alert alert--warning banner" role="status">${icon('monitor')}<div class="alert__body"><p class="alert__title">Quest needs Chrome or Edge to connect to your bike.</p><p>You can still look at routes, your ride history and your playlist here.</p></div></div>`,
      }),
      notes: [{ at: 'top: 10rem; right: 1rem;', text: 'No Connect button anywhere in this browser (L2-001 AC3). Ride setup shows its unsupported state.' }],
    }),
  },
}

const notFound = {
  id: 'not-found', kind: 'page', title: 'Not found', route: '/*', requirements: ['L2-006'],
  not_applicable: { loading: 'Nothing to load.', empty: 'A message, not a collection.', error: 'This page is itself the error.' },
  states: {
    default: () => ({
      desc: 'A link to a route or ride that is not on this device.',
      body: shell('home', 'quinn', `<div class="empty"><div class="empty__icon">${icon('search', 'icon icon--lg')}</div><h1 class="empty__title">That isn't on this device</h1><p class="empty__text">The route or ride you followed isn't here. Routes ship with Quest, and rides stay on the device they were ridden on.</p><div class="empty__actions"><a class="btn btn--primary" href="${page('home')}">Go to routes</a></div></div>`),
    }),
  },
}

/* ---------- The ride ------------------------------------------------------------------------- */

const rideState = (over = {}) => cockpit({ route: PYRAMID, ...workMoment(), ...over })
const SPRINT = routeById('sprint-25')

const ride = {
  id: 'ride', kind: 'page', title: 'The ride', route: '/ride', requirements: ['L2-005', 'L2-008', 'L2-009', 'L2-011', 'L2-012', 'L2-016', 'L2-019', 'L2-020', 'L2-023', 'L2-024', 'L2-026', 'L2-032'],
  states: {
    default: () => ({
      desc: 'Lap 2 of Pyramid 30, in the two-minute Work block, ahead of the best, with the video player in its corner.',
      body: rideState(),
      notes: [{ at: 'top: 45%; left: 40%;', text: 'The centre stays clear for the 3D scene. Segment, race and resistance sit left, intensity right, the player in a free corner (L2-023 AC1). On a phone in portrait the player shrinks beside the resistance and drops its previous and size buttons; the larger player keeps them.' }],
    }),
    loading: () => ({
      desc: 'The 3D scene is being prepared: the willow photo covers the load, with progress.',
      body: `<div class="ride"><main id="main" class="preparing"><img class="preparing__photo" src="${img('ride-preparing.jpg')}" alt="">
  <div class="preparing__card cockpit-panel"><h1 style="font: var(--text-h3)">Preparing Lakeside Park</h1><div class="progress" role="progressbar" aria-label="Loading the scenery" aria-valuenow="64" aria-valuemin="0" aria-valuemax="100" style="--value:64%"><div class="progress__bar"></div></div><p class="text-caption" style="color: var(--color-cockpit-muted)">Pyramid 30 · 30 min · 3 laps. The ride clock starts when you start pedalling.</p></div></main></div>`,
      notes: [{ at: 'top: 1rem; right: 1rem;', text: 'Three.js and the scenery load only when this screen opens, never in the first bundle (L2-019 AC2).' }],
    }),
    empty: () => ({
      desc: 'An empty playlist: the ride runs without a player and without a note.',
      body: rideState({ pip: 'none' }),
    }),
    error: () => ({
      desc: 'The 3D scene could not start on this device.',
      body: `<div class="ride"><main id="main" class="preparing"><img class="preparing__photo" src="${img('ride-preparing.jpg')}" alt="">
  <div class="ride-sheet cockpit-panel">${icon('monitor', 'icon icon--lg')}<h1>The scene couldn't start</h1><p>This device couldn't open the 3D view. Your bike is still connected and no ride has started.</p><div class="ride-sheet__actions"><button class="btn btn--primary btn--lg" type="button">${icon('refresh')}Try again</button><a class="btn btn--on-dark btn--lg" href="${page('setup')}">Back to ride setup</a></div></div></main></div>`,
    }),
    'warm-up': () => ({
      desc: 'Warm-up at 2:52; the difference to the best holds still until the first Work segment.',
      body: rideState({ elapsed: 172, kind: 'warm-up', segLeft: 128, segLen: 300, target: 10, bike: 10, lap: 1, lapLabel: 'Lap 1 of 3 next', next: { kind: 'work', target: 20, sec: 60 }, race: { state: 'level', delta: 0, youAt: 0, bestAt: 0, hold: 'Held still until the next Work segment.' }, stats: { watts: 138, rpm: 83, out: 17.2 } }),
    }),
    'cue-work': () => ({
      desc: 'A Work segment has just started: a big hot WORK label pulses over the scene with the new target.',
      body: rideState({ elapsed: 820, segLeft: 120, cue: { kind: 'work', target: 24 }, bike: 13, stats: { watts: 210, rpm: 96, out: 203.1 } }),
      notes: [{ at: 'bottom: 6rem; left: 40%;', text: 'Three strong beats over about 2 s, then it settles into the segment panel. Announced once. Never covers the target, intensity or race (L2-032).' }],
    }),
    'cue-recover': () => ({
      desc: 'Recovery has just started: a softer, cool RECOVER label pulses.',
      body: rideState({ elapsed: 940, kind: 'recovery', segLeft: 60, segLen: 60, target: 12, bike: 21, next: { kind: 'work', target: 22, sec: 60 }, race: { state: 'ahead', delta: 5.1, youAt: 58, bestAt: 54, hold: 'Held still until the next Work segment.' }, cue: { kind: 'recovery', target: 12 }, stats: { watts: 240, rpm: 74, out: 233.0 } }),
    }),
    'cue-warm-up': () => ({
      desc: 'The ride has just started: a calm WARM-UP cue.',
      body: rideState({ elapsed: 1, kind: 'warm-up', segLeft: 299, segLen: 300, target: 10, bike: 1, lap: 1, lapLabel: 'Lap 1 of 3 next', next: { kind: 'work', target: 20, sec: 60 }, race: { state: 'level', delta: 0, youAt: 0, bestAt: 0, hold: 'Held still until the next Work segment.' }, cue: { kind: 'warm-up', target: 10 }, stats: { watts: 42, rpm: 61, out: 0.1 } }),
    }),
    'cue-cool-down': () => ({
      desc: 'The last lap is done: a calm COOL-DOWN cue.',
      body: rideState({ elapsed: 1500, kind: 'cool-down', segLeft: 300, segLen: 300, target: 8, bike: 12, lap: 3, lapLabel: 'Cool-down', next: null, race: { state: 'ahead', delta: 6.4, youAt: 100, bestAt: 96, hold: 'Final: your Work segments are done.' }, cue: { kind: 'cool-down', target: 8 }, stats: { watts: 150, rpm: 80, out: 296.4 } }),
    }),
    behind: () => ({
      desc: 'Work segment, behind the best by 3.1 kJ: words, a down arrow and amber, never colour alone.',
      body: rideState({ race: { state: 'behind', delta: -3.1, youAt: 45, bestAt: 49 }, stats: { watts: 251, rpm: 86, out: 205.2 } }),
    }),
    recovery: () => ({
      desc: 'Recovery segment at 13:05; the gap to the best holds still.',
      body: rideState({ elapsed: 785, kind: 'recovery', segLeft: 35, segLen: 60, target: 12, bike: 12, next: { kind: 'work', target: 24, sec: 120 }, race: { state: 'ahead', delta: 2.8, youAt: 47, bestAt: 45, hold: 'Held still until the next Work segment.' }, stats: { watts: 118, rpm: 72, out: 198.7 } }),
    }),
    'cool-down': () => ({
      desc: 'Cool-down with 2:50 left; next is the end of the ride.',
      body: rideState({ elapsed: 1630, kind: 'cool-down', segLeft: 170, segLen: 300, target: 8, bike: 8, lap: 3, lapLabel: 'Cool-down', next: null, race: { state: 'ahead', delta: 6.4, youAt: 100, bestAt: 96, hold: 'Final: your Work segments are done.' }, stats: { watts: 104, rpm: 74, out: 314.9 } }),
    }),
    countdown: () => ({
      desc: 'The last three seconds of a Work segment: a 3-2-1 builds to the change.',
      body: rideState({ elapsed: 937, segLeft: 3, countdown: 3, stats: { watts: 318, rpm: 101, out: 232.4 } }),
    }),
    'intensity-change': () => ({
      desc: 'The rider raised intensity to 7 during Work: target 24 becomes 29 and shows Work +20%.',
      body: rideState({ target: 29, bike: 26, change: `${icon('arrow-up', 'icon icon--sm')}Work +20%`, intensity: { level: 7, moving: true, tip: 'Work +20% from now on' } }),
      notes: [{ at: 'bottom: 14rem; left: 2rem;', text: 'Applies within 1 s to this Work segment and every later one; Warm-up, Recovery and Cool-down keep the route\'s targets (L2-024). The bike settles 26 → 29.' }],
    }),
    'intensity-recovery': () => ({
      desc: 'Intensity moved during Recovery: it says it applies to the next Work segment.',
      body: rideState({ elapsed: 785, kind: 'recovery', segLeft: 35, segLen: 60, target: 12, bike: 12, next: { kind: 'work', target: 29, sec: 120 }, race: { state: 'ahead', delta: 2.8, youAt: 47, bestAt: 45, hold: 'Held still until the next Work segment.' }, intensity: { level: 7, moving: true, tip: 'Applies to your next Work segment' }, stats: { watts: 118, rpm: 72, out: 198.7 } }),
    }),
    'intensity-max': () => ({
      desc: 'Intensity at 10: Raise is disabled and the target is clamped to the bike\'s top of 32.',
      body: rideState({ target: 32, bike: 32, change: 'Bike maximum', intensity: { level: 10 }, stats: { watts: 402, rpm: 88, out: 221.9 } }),
      notes: [{ at: 'bottom: 14rem; left: 2rem;', text: 'Level 10 asks for 24 × 1.5 = 36, above the bike\'s range of 1–32, so Quest sends 32 (L2-009 AC2, L2-024 AC4).' }],
    }),
    'no-best': () => ({
      desc: 'First ride on Sprint Sixes 25: work energy so far instead of a comparison.',
      body: cockpit({ route: SPRINT, ...workMoment(), elapsed: 560, segLeft: 18, segLen: 30, target: 30, bike: 30, lap: 1, next: { kind: 'recovery', target: 11, sec: 90 }, race: { state: 'none', you: 12.6 }, stats: { watts: 352, rpm: 104, out: 70.3 } }),
    }),
    'player-moved': () => ({
      desc: 'The rider dragged the player to the top-right corner, where it snapped.',
      body: rideState({ pip: 'top' }),
    }),
    'player-large': () => ({
      desc: 'The player at its larger size, still clear of every ride panel.',
      body: rideState({ pip: 'large' }),
    }),
    'player-hidden': () => ({
      desc: 'The player is hidden: a small Video chip brings it back.',
      body: rideState({ pip: 'hidden' }),
    }),
    'playlist-end': () => ({
      desc: 'The last video ended: End of playlist with Play again.',
      body: rideState({ pip: 'end' }),
    }),
    offline: () => ({
      desc: 'No network: no player, and a dismissible note says videos need a network.',
      body: rideState({ pip: 'offline' }),
    }),
    final: () => ({
      desc: 'The final seconds of the cool-down: the ride is about to end on its own.',
      body: rideState({ elapsed: 1797, kind: 'cool-down', segLeft: 3, segLen: 300, target: 8, bike: 8, lap: 3, lapLabel: 'Cool-down', next: null, countdown: 3, race: { state: 'ahead', delta: 6.4, youAt: 100, bestAt: 96, hold: 'Final: your Work segments are done.' }, stats: { watts: 98, rpm: 70, out: 322.6 } }),
    }),
    finishing: () => ({
      desc: 'The ride ended on its own: a short celebration while the bike drops to its lowest resistance, then the summary.',
      body: rideState({ elapsed: 1800, kind: 'cool-down', segLeft: 0, segLen: 300, target: 1, bike: 3, lap: 3, lapLabel: 'Cool-down', next: null, race: { state: 'ahead', delta: 6.4, youAt: 100, bestAt: 96, hold: 'Final: your Work segments are done.' }, stats: { watts: 40, rpm: 52, out: 323.0 }, pip: 'none', inert: true, overlay: `<div class="ride-veil"><div class="ride-sheet cockpit-panel" role="status"><span class="big-count" style="font-size: var(--font-size-metric-lg)">${icon('flag', 'icon icon--lg')}</span><h2>New personal best!</h2><p>188.4 kJ of work energy, 6.4 kJ more than your best. Opening your summary…</p></div></div>` }),
      notes: [{ at: 'top: 1rem; right: 1rem;', text: 'Quest sets the bike to the lowest resistance of its range when the last segment ends (L2-010 AC2), then shows the summary after about 2 s.' }],
    }),
  },
}

/* ---------- Dialogs ------------------------------------------------------------------------ */

function addRiderPanel({ value = '', error = '', busy = false, summary = '' } = {}) {
  return `<form novalidate><div class="dialog__header"><div style="flex: 1"><h2 class="dialog__title" id="dlg-title">Add a rider</h2><p id="dlg-desc" class="text-muted" style="margin-top: var(--space-1)">Just a name: no password, no account. Your rides stay on this device.</p></div>${closeBtn()}</div>
  <div class="dialog__body stack">${summary}
    <div class="field"><label class="field__label" for="name">Your name</label><input class="input input--lg" id="name" type="text" autocomplete="given-name" maxlength="40" value="${esc(value)}"${error ? ' aria-invalid="true" aria-describedby="name-error"' : ' aria-describedby="name-help"'}${busy ? ' readonly' : ' autofocus'}>
    ${error ? `<p class="field__error" id="name-error">${error}</p>` : '<p class="field__help" id="name-help">Up to 30 characters.</p>'}</div>
  </div>
  <div class="dialog__footer"><button class="btn" type="button"${busy ? ' disabled' : ''}>Cancel</button><button class="btn btn--primary" type="submit"${busy ? ' aria-busy="true"' : ''}>Add rider</button></div></form>`
}
const ridersUnder = () => ridersBody(household(), { current: 'quinn' })

const addRider = {
  id: 'add-rider', kind: 'dialog', title: 'Add a rider', opens_from: 'riders', requirements: ['L2-030'],
  states: {
    default: () => ({ desc: 'One field, Your name, and Add rider.', body: overDialog(ridersUnder(), addRiderPanel({ value: 'Priya' })) }),
    busy: () => ({ desc: 'Saving the new rider; Add rider is busy and Cancel is disabled.', body: overDialog(ridersUnder(), addRiderPanel({ value: 'Priya', busy: true })) }),
    invalid: () => ({ desc: 'Submitted empty.', body: overDialog(ridersUnder(), addRiderPanel({ error: 'Enter your name.' })) }),
    duplicate: () => ({
      desc: 'The same name as an existing rider apart from capitals and spaces.',
      body: overDialog(ridersUnder(), addRiderPanel({ value: ' quinn', error: `Quinn is already riding here. <a href="${page('home')}">Pick Quinn instead.</a>` })),
    }),
    'too-long': () => ({ desc: 'A name over 30 characters.', body: overDialog(ridersUnder(), addRiderPanel({ value: 'Maximiliana Featherstonehaugh-Smythe', error: 'Use 30 characters or fewer. This name has 36.' })) }),
  },
}

const setupUnder = (bike = 'none') => setupBody({ bike })

function connectPanel({ state = 'default' } = {}) {
  const busy = state === 'busy' || state === 'picker'
  const top = {
    default: '',
    picker: `<div class="inline-status" role="status"><span class="spinner"></span>Waiting for you to pick your bike in the list…</div>`,
    busy: `<div class="stack stack--sm" role="status"><p class="inline-status"><span class="spinner"></span>Connecting to ${BIKE}…</p><div class="progress progress--indeterminate" aria-hidden="true"><div class="progress__bar"></div></div></div>`,
    cancelled: alert('info', 'No bike connected', 'You closed the list before picking a bike.'),
    failed: alert('danger', "Couldn't connect to the bike.", "Make sure it's on and nearby, then pedal a few strokes to wake it."),
  }[state]
  if (state === 'success')
    return `<div class="dialog__header"><div class="dialog__icon dialog__icon--info" aria-hidden="true" style="background: var(--color-success-bg); color: var(--color-success-icon)">${icon('check')}</div><div style="flex: 1"><h2 class="dialog__title" id="dlg-title">Connected to ${BIKE}</h2><p id="dlg-desc" class="text-muted" style="margin-top: var(--space-1)">Resistance 1 to 32. Quest sets it as you ride.</p></div></div>
  <div class="dialog__footer"><a class="btn btn--primary" href="${page('setup')}" autofocus>Done</a></div>`
  return `<div class="dialog__header"><div class="dialog__icon dialog__icon--info" aria-hidden="true">${icon('bluetooth')}</div><div style="flex: 1"><h2 class="dialog__title" id="dlg-title">Connect your bike</h2><p id="dlg-desc" class="text-muted" style="margin-top: var(--space-1)">Turn the bike on and pedal a few strokes to wake it. Then choose Connect and pick your bike in the list your browser shows.</p></div>${closeBtn()}</div>
  <div class="dialog__body">${top}</div>
  <div class="dialog__footer"><a class="btn" href="${page('setup', 'disconnected')}">Not now</a><button class="btn btn--primary" type="button"${busy ? ' aria-busy="true"' : ' autofocus'}>${state === 'cancelled' || state === 'failed' ? 'Try again' : 'Connect'}</button></div>`
}

const chooser = `<div class="bt-chooser" role="presentation" aria-hidden="true"><h2>quest.example wants to pair</h2><ul><li aria-selected="true">${BIKE}</li><li>ECH-SPORT-7C02</li><li>Unknown or unsupported device (C4:2E:91)</li></ul><div class="bt-chooser__actions"><span>Cancel</span><span>Pair</span></div></div>`

const connectBike = {
  id: 'connect-bike', kind: 'dialog', title: 'Connect your bike', opens_from: 'setup', requirements: ['L2-001'],
  not_applicable: { invalid: 'No field to fill: the bike is picked in the browser\'s own list.' },
  states: {
    default: () => ({ desc: 'How to wake the bike, and Connect.', body: overDialog(setupUnder(), connectPanel()) }),
    picker: () => ({
      desc: "The browser's own Bluetooth list is open over Quest; Quest waits.",
      body: overDialog(setupUnder(), connectPanel({ state: 'picker' })) + chooser,
      notes: [{ at: 'top: 14rem; right: 1rem;', text: 'Chrome or Edge draws this list, not Quest; it is shown only to place it. Quest filters it to supported bikes (docs/protocol).' }],
    }),
    busy: () => ({ desc: 'The bike was picked and is connecting.', body: overDialog(setupUnder(), connectPanel({ state: 'busy' })) }),
    success: () => ({
      desc: "Connected: the bike's name as text and its resistance range.",
      body: overDialog(setupUnder('connected'), connectPanel({ state: 'success' })),
      notes: [{ at: 'top: 1rem; right: 1rem;', text: 'Closes on its own after 1.5 s and returns to Ride setup with the bike shown as connected. The name is shown as text (L2-001 AC4).' }],
    }),
    cancelled: () => ({ desc: 'The rider closed the list without picking a bike.', body: overDialog(setupUnder(), connectPanel({ state: 'cancelled' })) }),
    failed: () => ({ desc: 'The connection failed.', body: overDialog(setupUnder(), connectPanel({ state: 'failed' })) }),
  },
}

const rideUnder = (over = {}) => rideState({ inert: false, dim: true, ...over })

function sheetDialog(inner) {
  return `<div class="ride-veil"><div class="ride-sheet cockpit-panel" role="dialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-desc" data-dismiss-on-escape>${inner}</div></div>`
}
const rideBehind = (over = {}) => `<div inert aria-hidden="true">${rideUnder(over)}</div>`

const pause = {
  id: 'pause', kind: 'dialog', title: 'Paused', opens_from: 'ride', requirements: ['L2-010', 'L2-011'],
  not_applicable: { busy: 'Resume and End ride act at once; nothing waits.', invalid: 'No inputs.' },
  states: {
    default: () => ({
      desc: 'The ride is paused over the dimmed scene: where the rider is, Resume, and End ride.',
      body: rideBehind() + sheetDialog(`<h2 id="dlg-title">Paused</h2><p id="dlg-desc">The clock and segments are stopped. Quest sends no resistance changes until you resume.</p>
  <dl class="ride-sheet__facts"><div><dt>Segment</dt><dd>Work · <span class="num">1:12</span></dd></div><div><dt>Lap</dt><dd class="num">2 of 3</dd></div><div><dt>Ride time</dt><dd class="num">14:28</dd></div><div><dt>Your best</dt><dd>Ahead <span class="num">+4.2</span></dd></div></dl>
  <div class="ride-sheet__actions"><button class="btn btn--primary btn--xl" type="button" autofocus>${icon('play')}Resume</button><a class="btn btn--on-dark btn--lg" href="${dialog('end-ride')}">End ride</a></div>`),
      notes: [{ at: 'top: 1rem; right: 1rem;', text: 'Space pauses and resumes. Resume continues exactly where it stopped (L2-011 AC2).' }],
    }),
  },
}

function reconnectSheet(state) {
  if (state === 'success')
    return `<span class="big-count num" aria-hidden="true">3</span><h2 id="dlg-title">Bike reconnected</h2><p id="dlg-desc">Target resistance 24 is sent again. Your ride resumes from 14:28 in 3 seconds.</p>`
  if (state === 'failed')
    return `${icon('alert', 'icon icon--lg')}<h2 id="dlg-title">Couldn't reconnect to the bike.</h2><p id="dlg-desc">Check that it's on and nearby. Try again to pick it in the list, or end the ride and keep it as recorded so far.</p>
  <div class="ride-sheet__actions"><button class="btn btn--primary btn--lg" type="button" autofocus>${icon('bluetooth')}Try again</button><a class="btn btn--on-dark btn--lg" href="${dialog('end-ride')}">End ride</a></div>`
  const left = state === 'busy' ? 0 : 47
  return `<div class="countdown-ring" role="timer" aria-label="${left} seconds left to reconnect"><svg viewBox="0 0 112 112" aria-hidden="true"><circle class="countdown-ring__track" cx="56" cy="56" r="50"/><circle class="countdown-ring__bar" cx="56" cy="56" r="50" stroke-dasharray="${((left / 60) * 314).toFixed(0)} 314"/></svg><span class="num">0:${String(left).padStart(2, '0')}</span></div>
  <h2 id="dlg-title">${state === 'busy' ? 'Connecting…' : 'Bike disconnected. Reconnecting…'}</h2><p id="dlg-desc">${state === 'busy' ? `Connecting to ${BIKE} you picked. Your ride stays paused.` : `Your ride is paused at 14:28. Quest is looking for ${BIKE} by itself; pedal a few strokes to wake it.`}</p>
  <div class="ride-sheet__actions"><a class="btn btn--on-dark btn--lg" href="${dialog('end-ride')}">End ride</a></div>`
}

const reconnect = {
  id: 'reconnect', kind: 'dialog', title: 'Reconnecting to the bike', opens_from: 'ride', requirements: ['L2-003'],
  not_applicable: { invalid: 'No inputs.' },
  states: {
    default: () => ({
      desc: 'The bike dropped mid-ride: the ride paused itself and Quest is reconnecting, with 47 of 60 seconds left.',
      body: rideBehind({ ble: 'reconnecting' }) + sheetDialog(reconnectSheet('default')),
      notes: [{ at: 'top: 1rem; right: 1rem;', text: 'ble is reconnecting and the clock is paused; no picker is shown (L2-003 AC1).' }],
    }),
    busy: () => ({ desc: 'After Try again the rider picked the bike, and it is connecting.', body: rideBehind({ ble: 'reconnecting' }) + sheetDialog(reconnectSheet('busy')) }),
    success: () => ({ desc: 'The bike came back: a 3-2-1 before the ride resumes.', body: rideBehind() + sheetDialog(reconnectSheet('success')) }),
    failed: () => ({ desc: 'Sixty seconds passed without the bike: Try again or End ride.', body: rideBehind({ ble: 'reconnecting' }) + sheetDialog(reconnectSheet('failed')) }),
  },
}

function endRidePanel(state) {
  return `<div class="dialog__header"><div class="dialog__icon dialog__icon--danger" aria-hidden="true">${icon('flag')}</div><div style="flex: 1"><h2 class="dialog__title" id="dlg-title">End this ride?</h2><p id="dlg-desc" class="text-muted" style="margin-top: var(--space-1)">Your ride so far will be saved, but a ride ended early can't become your personal best.</p></div></div>
  <div class="dialog__body">${state === 'failed' ? alert('danger', "Your ride couldn't be saved", 'The device storage refused it. Quest keeps the ride on screen; try again, or keep riding.') : ''}${state === 'busy' ? '<p class="inline-status" role="status"><span class="spinner"></span>Saving your ride…</p>' : ''}</div>
  <div class="dialog__footer"><button class="btn" type="button"${state === 'busy' ? ' disabled' : ' autofocus'}>Keep riding</button><button class="btn btn--danger" type="button"${state === 'busy' ? ' aria-busy="true"' : ''}>${state === 'failed' ? 'Try again' : 'End ride'}</button></div>`
}

const endRide = {
  id: 'end-ride', kind: 'dialog', title: 'End ride early', opens_from: 'ride', requirements: ['L2-011', 'L2-014', 'L2-015'],
  not_applicable: { invalid: 'No inputs.' },
  states: {
    default: () => ({ desc: 'Confirm ending early; Keep riding is the default.', body: overDialog(rideUnder(), endRidePanel('default'), { cockpitDialog: true }) }),
    busy: () => ({ desc: 'Saving the ride as recorded so far.', body: overDialog(rideUnder(), endRidePanel('busy'), { cockpitDialog: true }) }),
    failed: () => ({ desc: 'The ride could not be written to device storage.', body: overDialog(rideUnder(), endRidePanel('failed'), { cockpitDialog: true }) }),
  },
}

/* ---------- Notifications --------------------------------------------------------------------- */

const toast = (tone, title, text, action = '') => `<div class="toast toast--${tone}"${tone === 'danger' ? ' role="alert"' : ''}>${icon({ info: 'info', success: 'check', warning: 'alert', danger: 'alert' }[tone])}<div class="toast__body"><p class="toast__title">${title}</p>${text ? `<p class="toast__text">${text}</p>` : ''}${action}</div><button class="close" type="button" aria-label="Dismiss">${icon('x', 'icon icon--sm')}</button>${tone === 'danger' ? '' : '<span class="toast__progress" aria-hidden="true"></span>'}</div>`

const appToast = {
  id: 'playlist-toast', kind: 'notification', title: 'Playlist toast', opens_from: 'playlist', requirements: ['L2-022'],
  states: {
    info: () => ({ desc: 'Videos from a playlist link were added.', body: playlistBody({ toasts: toast('info', 'Added 6 videos', 'From “Spin Class Favourites”, at the end of your playlist.') }) }),
    success: () => ({
      desc: 'A video was removed, with Undo.',
      body: playlistBody({ videos: VIDEOS.filter((v) => v.id !== 'v2'), toasts: toast('success', 'Removed “Festival Main Stage Live Set”', '', '<button class="toast__action" type="button">Undo</button>') }),
      notes: [{ at: 'bottom: 6rem; right: 1rem;', text: 'Leaves after 8 s; hovering or focusing it holds it. Undo puts the video back in its place.' }],
    }),
    warning: () => ({ desc: 'Some videos in a playlist could not be added.', body: playlistBody({ toasts: toast('warning', '2 videos were skipped', 'They are private or removed on YouTube. The other 4 were added.') }) }),
    danger: () => ({ desc: 'The playlist could not be saved; the toast stays until dismissed.', body: playlistBody({ toasts: toast('danger', "Couldn't save your playlist", 'Your change is kept on this screen. Try again before you leave.', '<button class="toast__action" type="button">Try again</button>') }) }),
    stacked: () => ({
      desc: 'Three toasts at once, newest at the bottom.',
      body: playlistBody({ toasts: toast('info', 'Added 6 videos', 'From “Spin Class Favourites”.') + toast('warning', '2 videos were skipped', 'They are private or removed on YouTube.') + toast('success', 'Removed “Le Tour: the greatest mountain stages”', '', '<button class="toast__action" type="button">Undo</button>') }),
    }),
  },
}

const notice = (tone, ic, text, dismiss = true) => `<div class="ride-note cockpit-panel" role="${tone === 'danger' ? 'alert' : 'status'}" data-tone="${tone}">${icon(ic)}<span>${text}</span>${dismiss ? `<button type="button" aria-label="Dismiss">${icon('x')}</button>` : ''}</div>`
const rideWithNotice = (n, over = {}) => rideState({ ...over, overlay: `<div class="toast-region toast-region--top" role="status" aria-live="polite" style="top: 7rem">${n}</div>` })

const rideNotice = {
  id: 'ride-notice', kind: 'notification', title: 'Ride notice', opens_from: 'ride', requirements: ['L2-003', 'L2-009', 'L2-014', 'L2-023'],
  states: {
    info: () => ({ desc: 'Shown once when a ride starts with no network: videos need one.', body: rideWithNotice(notice('info', 'wifi-off', 'Videos need a network. Your ride goes on.'), { pip: 'none' }) }),
    success: () => ({ desc: 'The bike came back and the ride resumed.', body: rideWithNotice(notice('success', 'bluetooth', 'Bike reconnected. Target resistance 24 sent again.')) }),
    warning: () => ({ desc: 'Intensity asks for more than the bike can do.', body: rideWithNotice(notice('warning', 'alert', "Your bike's top resistance is 32, so Work segments are capped there."), { target: 32, bike: 32, intensity: { level: 10 } }) }),
    danger: () => ({ desc: 'The device refused to save ride data; Quest keeps it and retries.', body: rideWithNotice(notice('danger', 'database', "Couldn't save to this device. Your ride is kept in memory and Quest keeps trying.", false)) }),
  },
}

home.states.fullscreen = () => ({ desc: 'Exit fullscreen from Routes.', body: homeBody('quinn') })
home.states['no-fullscreen'] = () => ({ desc: 'Fullscreen unavailable.', body: homeBody('quinn') })

export const SCREENS = [riders, home, route, setup, scenery, look, playlist, ride, summary, history, unsupported, notFound, addRider, connectBike, pause, reconnect, endRide, appToast, rideNotice]
