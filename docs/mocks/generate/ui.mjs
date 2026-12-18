// Shared pieces of every mock: escaping, icons, the header, avatars, segment
// profiles and the ride cockpit. They write the classes of assets/ui.css.
import {
  KINDS, timeline, routeSeconds, routeMinutes, lookById, lookName, riderById, clock, kj,
} from './data.mjs'

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Paths, relative to a mock two folders deep (pages/<id>/<state>.html).
export let FROM = 'pages'
export const setFrom = (kind) => (FROM = kind)
export const page = (id, state = 'default') => (FROM === 'pages' ? `../${id}/${state}.html` : `../../pages/${id}/${state}.html`)
export const dialog = (id, state = 'default') => (FROM === 'dialogs' ? `../${id}/${state}.html` : `../../dialogs/${id}/${state}.html`)
export const A = '../../assets/'
export const img = (path) => `${A}img/${path}`

const PATHS = {
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  sunrise: '<path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
  waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  snowflake: '<path d="M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"/>',
  playlist: '<path d="M12 12H3M16 6H3M12 18H3M16 12l5 3-5 3v-6Z"/>',
  routes: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'arrow-left': '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
  'arrow-up': '<path d="m5 12 7-7 7 7M12 19V5"/>',
  'arrow-down': '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  'trending-up': '<path d="m22 7-8.5 8.5-5-5L2 17M16 7h6v6"/>',
  'trending-down': '<path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  'wifi-off': '<path d="M12 20h.01M8.5 16.43a5 5 0 0 1 7 0M2 8.82a15 15 0 0 1 4.17-2.65M10.66 5c4.01-.36 8.14.9 11.34 3.76M16.85 11.25a10 10 0 0 1 2.22 1.68M5 13a10 10 0 0 1 5.24-2.76M2 2l20 20"/>',
  grip: '<path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01" stroke-width="3"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  'skip-back': '<path d="M19 20 9 12l10-8v16zM5 19V5"/>',
  'skip-forward': '<path d="m5 4 10 8-10 8V4zM19 5v14"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  'volume-off': '<path d="M11 5 6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6"/>',
  maximize: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  minimize: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  'eye-off': '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20"/>',
  video: '<path d="m22 8-6 4 6 4V8ZM2 6h14v12H2z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  image: '<path d="M3 3h18v18H3zM21 15l-5-5L5 21M9 9h.01"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
  monitor: '<path d="M2 3h20v14H2zM8 21h8M12 17v4M9.5 7.5l5 5M14.5 7.5l-5 5"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M8.5 8.5l5 5M13.5 8.5l-5 5"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM5 3v4M3 5h4M19 17v4M17 19h4"/>',
  bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  gauge: '<path d="m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
}

export const icon = (name, cls = 'icon') =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`

export const wordmark = () => `<a class="wordmark" href="${page('home')}" aria-label="Quest, routes">
  <svg class="wordmark__mark" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8"/><path d="M8 19.5 13 8.5h4.2l-3.4 7.4h5.6L17.6 20H8z"/></svg>
  <span class="wordmark__name" aria-hidden="true">Quest</span></a>`

/** A rider's head and shoulders from behind, as the chase camera sees them. Colours are the rider's look (data). */
export function avatar(lookId, cls = '') {
  const l = lookById(lookId)
  const broad = l.build === 'muscular'
  return `<span class="rider-avatar ${cls}"><svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="${broad ? 'M3 41c1-10 7-15 17-15s16 5 17 15z' : 'M7 41c1-9 6-14 13-14s12 5 13 14z'}" fill="${l.kit}" stroke="rgb(0 0 0 / .18)"/>
    <rect x="17" y="21" width="6" height="7" rx="2" fill="#c48664"/><ellipse cx="20" cy="17" rx="7.2" ry="7.6" fill="#c48664"/>
    <path d="M11.5 17.5c0-6 3.8-10 8.5-10s8.5 4 8.5 10c-2.4-1.3-5.2-2-8.5-2s-6.1.7-8.5 2z" fill="${l.helmet}"/>
    <path d="M15 10.5l1.4 5M20 9.2v5.8M25 10.5l-1.4 5" stroke="rgb(0 0 0 / .28)" stroke-width="1.3" stroke-linecap="round"/></svg></span>`
}

/** A rider on a bike, side on. Build and height change the figure; helmet and kit colour it. */
export function figure(lookId, labelled = true) {
  const l = lookById(lookId)
  const tall = l.height === 'tall'
  const broad = l.build === 'muscular'
  const limb = broad ? 9 : 6.5
  const torso = broad ? 13 : 9.5
  const lift = tall ? 0 : 10
  const saddle = { x: 92, y: 92 + lift }
  const bar = { x: 152, y: 86 + lift * 0.8 }
  const hip = { x: saddle.x + 2, y: saddle.y - 8 }
  const sh = { x: tall ? 140 : 134, y: tall ? 50 + lift : 58 + lift }
  const head = { x: sh.x + 14, y: sh.y - 15 }
  const r = tall ? 32 : 30
  const a11y = labelled ? `role="img" aria-label="${esc(lookName(l))}"` : 'aria-hidden="true"'
  return `<svg class="rider-figure" viewBox="0 0 220 170" ${a11y}>
  <ellipse cx="110" cy="160" rx="86" ry="5" fill="rgb(0 0 0 / .12)"/>
  <circle cx="60" cy="126" r="${r}" fill="none" stroke="#20292c" stroke-width="5"/><circle cx="166" cy="126" r="${r}" fill="none" stroke="#20292c" stroke-width="5"/>
  <path d="M60 126 L104 126 L${saddle.x} ${saddle.y + 4} Z M104 126 L${bar.x - 6} ${bar.y + 6} L${saddle.x} ${saddle.y + 4} M${bar.x - 6} ${bar.y + 6} L166 126" fill="none" stroke="${l.helmet}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M${bar.x - 8} ${bar.y} h12 q6 0 6 7" fill="none" stroke="#20292c" stroke-width="4" stroke-linecap="round"/>
  <path d="M${saddle.x - 9} ${saddle.y} h16" stroke="#20292c" stroke-width="5" stroke-linecap="round"/>
  <path d="M${hip.x} ${hip.y} L118 ${110 + lift * 0.3} L112 140" fill="none" stroke="#a8705a" stroke-width="${limb}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${hip.x} ${hip.y} Q${(hip.x + sh.x) / 2} ${sh.y - 8} ${sh.x} ${sh.y}" fill="none" stroke="${l.kit}" stroke-width="${torso * 2}" stroke-linecap="round"/>
  <path d="M${hip.x} ${hip.y} Q${(hip.x + sh.x) / 2} ${sh.y - 8} ${sh.x} ${sh.y}" fill="none" stroke="rgb(0 0 0 / .16)" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M${hip.x} ${hip.y} L106 ${112 + lift * 0.3} L100 146" fill="none" stroke="#c48664" stroke-width="${limb + 0.5}" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${hip.x} ${hip.y} L102 ${104 + lift * 0.2}" stroke="#151b1e" stroke-width="${limb + 5}" stroke-linecap="round"/>
  <path d="M${sh.x} ${sh.y} L${bar.x - 2} ${bar.y - 2}" stroke="#c48664" stroke-width="${limb - 1}" stroke-linecap="round"/>
  <path d="M${sh.x} ${sh.y} L${sh.x + 6} ${sh.y + 10}" stroke="${l.kit}" stroke-width="${limb + 2}" stroke-linecap="round"/>
  <circle cx="${head.x}" cy="${head.y}" r="10" fill="#c48664"/>
  <path d="M${head.x - 13} ${head.y + 1} q2 -14 15 -14 q11 0 12 12 z" fill="${l.helmet}" stroke="rgb(0 0 0 / .2)"/></svg>`
}

export function header(active, riderId = 'quinn') {
  const r = riderById(riderId)
  const nav = (id, label, ic) =>
    `<a class="nav-link" href="${page(id)}"${active === id ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`
  return `<header class="app-header"><div class="container app-header__inner">
  ${wordmark()}
  <span class="app-header__spacer"></span>
  <nav class="app-header__nav" aria-label="Primary">
    ${nav('home', 'Routes', 'routes')}${nav('history', 'Ride history', 'history')}${nav('playlist', 'Playlist', 'playlist')}
  </nav>
  <a class="rider-switch" href="${page('riders')}" aria-label="Riding as ${esc(r.name)}. Switch rider">${avatar(r.look, 'rider-avatar--sm')}<span class="rider-switch__name">${esc(r.name)}</span>${icon('chevron-down', 'icon icon--sm')}</a>
</div></header>`
}

export const segmentTag = (kind) =>
  `<span class="segment-tag" data-kind="${kind}"><span class="segment-tag__chip" data-kind="${kind}">${icon(KINDS[kind].icon)}</span>${KINDS[kind].label}</span>`

export const legend = () =>
  `<div class="segment-legend" role="list" aria-label="Segment kinds">${Object.keys(KINDS)
    .map((k) => `<span role="listitem">${segmentTag(k)}</span>`)
    .join('')}</div>`

const height = (target) => `${Math.max(18, Math.round((target / 32) * 100))}%`

/** The route's segments as bars: width is time, height is target resistance, Work is hatched (L2-006). */
export function profile(route, { large = false } = {}) {
  const segs = timeline(route)
  const summary = `${route.name}: warm-up, then ${route.laps} laps of ${route.lap.length} segments, then cool-down`
  const bars = segs
    .map(
      (s) =>
        `<span class="profile__bar" data-kind="${s.kind}" style="--seconds:${s.sec};--height:${height(s.target)}">${
          large ? `<span class="profile__target">${s.target}</span>${icon(KINDS[s.kind].icon)}` : ''
        }</span>`,
    )
    .join('')
  if (!large) return `<div class="profile" role="img" aria-label="${esc(summary)}">${bars}</div>`
  const lapSec = route.lap.reduce((n, s) => n + s.sec, 0)
  const parts = [{ name: 'Warm-up', sec: route.warmUp.sec, at: 0 }]
  let at = route.warmUp.sec
  for (let l = 1; l <= route.laps; l++) {
    parts.push({ name: `Lap ${l}`, sec: lapSec, at })
    at += lapSec
  }
  parts.push({ name: 'Cool-down', sec: route.coolDown.sec, at })
  return `<div class="profile profile--lg" role="img" aria-label="${esc(summary)}. Target resistance from ${Math.min(...segs.map((s) => s.target))} to ${Math.max(...segs.map((s) => s.target))}.">${bars}</div>
  <div class="profile-axis" aria-hidden="true">${parts
    .map((p) => `<span class="profile-axis__part" style="--seconds:${p.sec}"><b>${p.name}</b>${clock(p.at)}</span>`)
    .join('')}</div>`
}

export const routeMeta = (route) => `${routeMinutes(route)} min · ${route.laps} laps`

/* ---------- The ride cockpit ---------------------------------------------------- */

export function routeStrip(route, elapsed) {
  const total = routeSeconds(route)
  const segs = timeline(route)
  return `<div class="route-strip" role="img" aria-label="Ride progress: ${clock(elapsed)} of ${clock(total)}">${segs
    .map((s) => `<span class="route-strip__seg" data-kind="${s.kind}" style="--seconds:${s.sec}"${s.start + s.sec <= elapsed ? ' data-done' : ''}></span>`)
    .join('')}<span class="route-strip__marker" style="--at:${((elapsed / total) * 100).toFixed(2)}%"></span></div>`
}

/**
 * The cockpit state: one object describes a moment of a ride, and the cockpit
 * draws it. Fields: route, elapsed, kind, segLeft, segLen, target, next, lap,
 * race {state, delta, you, best, hold}, intensity {level, moving, tip},
 * bike (reported resistance), stats {watts, rpm, out}, pip ('shown'|'large'|
 * 'hidden'|'top'|'end'|'none'|'offline'), cue, countdown, ble.
 */
export function cockpit(s) {
  const route = s.route
  const total = routeSeconds(route)
  const k = KINDS[s.kind]
  // Cool → lime over levels 1–5, lime → hot over 6–10, so the middle never turns muddy.
  const heat = (lvl) =>
    lvl <= 5
      ? `--heat-from:var(--color-intensity-cool);--heat-to:var(--color-intensity-mid);--heat:${Math.round(((lvl - 1) / 4) * 100)}%`
      : `--heat-from:var(--color-intensity-mid);--heat-to:var(--color-intensity-hot);--heat:${Math.round(((lvl - 5) / 5) * 100)}%`
  const lvl = s.intensity?.level ?? 5
  const levels = Array.from({ length: 10 }, (_, i) => i + 1)
    .map((n) => `<span class="thermo__level"${n <= lvl ? ` data-filled style="${heat(n)}"` : ''}>${n}</span>`)
    .join('')
  const race = s.race
  const raceWords = {
    ahead: 'Ahead of your best',
    behind: 'Behind your best',
    level: 'Level with your best',
    none: 'Work energy',
  }[race.state]
  const raceIcon = { ahead: 'trending-up', behind: 'trending-down', level: 'trending-up', none: 'flame' }[race.state]
  const delta =
    race.state === 'none'
      ? `${kj(race.you)}<small> kJ</small>`
      : `${race.delta >= 0 ? '+' : '−'}${kj(Math.abs(race.delta))}<small> kJ</small>`
  const raceData = race.state === 'level' ? 'ahead' : race.state
  const pip = s.pip ?? 'shown'
  const video = s.video ?? 1
  const v = ['', 'v1', 'v2', 'v3', 'v4', 'v5'][video] || 'v2'
  const vtitle = {
    v1: 'Synthwave Sprint Mix — 60 minutes of neon',
    v2: 'Festival Main Stage Live Set',
    v3: 'Le Tour: the greatest mountain stages',
  }[v]
  const pipHtml = (extra = '') => `<section class="pip cockpit-panel${pip === 'large' ? ' pip--large' : ''}${extra}" aria-label="Video player">
      <div class="pip__video"><img src="${img(`video/${v}.jpg`)}" alt="">${pip === 'end' ? `<div class="pip__end"><span>End of playlist</span><button class="btn btn--sm btn--primary" type="button">${icon('refresh')}Play again</button></div>` : ''}<span class="pip__grip" aria-hidden="true"></span></div>
      <div class="pip__progress" aria-hidden="true"><i style="--at:${pip === 'end' ? 100 : 38}%"></i></div>
      <p class="pip__title">${pip === 'end' ? 'Lo-fi beats for the cool-down' : esc(vtitle)}</p>
      <div class="pip__controls">
        <button type="button" aria-label="Previous video" data-pip-extra>${icon('skip-back')}</button>
        <button type="button" aria-label="${pip === 'end' ? 'Play' : 'Pause video'}">${icon(pip === 'end' ? 'play' : 'pause')}</button>
        <button type="button" aria-label="Next video"${pip === 'end' ? ' disabled' : ''}>${icon('skip-forward')}</button>
        <button type="button" aria-label="Mute" aria-pressed="false">${icon('volume')}</button>
        <button type="button" aria-label="${pip === 'large' ? 'Smaller player' : 'Larger player'}" data-pip-extra>${icon(pip === 'large' ? 'minimize' : 'maximize')}</button>
        <button type="button" aria-label="Hide video">${icon('eye-off')}</button>
      </div></section>`
  let bottomPip = ''
  if (pip === 'shown' || pip === 'large' || pip === 'end') bottomPip = pipHtml()
  if (pip === 'hidden') bottomPip = `<button class="pip-chip" type="button">${icon('video')}Video<span class="visually-hidden">: show the player</span></button>`
  if (pip === 'offline')
    bottomPip = `<div class="ride-note cockpit-panel" role="status">${icon('wifi-off')}<span>Videos need a network. Your ride goes on.</span><button type="button" aria-label="Dismiss">${icon('x')}</button></div>`
  const topPip = pip === 'top' ? `<div class="pip-corner-top">${pipHtml()}</div>` : ''
  const ble = s.ble ?? 'connected'
  const nextKind = s.next ? KINDS[s.next.kind] : null
  return `<div class="ride" data-kind="${s.kind}">
  <img class="ride__scene${s.dim ? ' ride__scene--dim' : ''}" src="${img('ride-lakeside.jpg')}" alt="Quinn's rider, tall with a red helmet, riding the lakeside path under willows, the lake and a distant skyline to the right.">
  ${routeStrip(route, s.elapsed)}
  <main id="main" class="cockpit"${s.inert ? ' inert aria-hidden="true"' : ''}>
    <h1 class="visually-hidden">Riding ${esc(route.name)}</h1>
    <div class="cockpit__top">
      <div class="ride-clock cockpit-panel" role="timer" aria-label="Ride time ${clock(s.elapsed)}, ${clock(total - s.elapsed)} left">
        <span class="ride-clock__elapsed num">${clock(s.elapsed)}</span><span class="ride-clock__left">${clock(total - s.elapsed)} left</span></div>
      <div class="ride-lap cockpit-panel"><strong>${s.lapLabel ?? `Lap ${s.lap} of ${route.laps}`}</strong><small>${esc(route.name)}</small></div>
      <dl class="live-stats cockpit-panel">
        <div><dt>Power</dt><dd class="num">${s.stats.watts}<small>W</small></dd></div>
        <div><dt>Cadence</dt><dd class="num">${s.stats.rpm}<small>rpm</small></dd></div>
        <div><dt>Output</dt><dd class="num">${kj(s.stats.out)}<small>kJ</small></dd></div>
      </dl>
      <span class="cockpit__spacer"></span>
      <span class="ble cockpit-panel" data-ble="${ble}" role="status">${icon('bluetooth')}<span>${ble === 'reconnecting' ? 'Reconnecting' : 'Bike connected'}</span></span>
      <button class="btn-round" type="button" aria-label="Pause ride" aria-keyshortcuts="Space">${icon('pause')}</button>
    </div>
    <section class="segment-panel cockpit-panel" data-kind="${s.kind}" aria-label="Current segment"${s.countdown ? ' data-countdown' : ''}>
      <div class="segment-panel__kind"><span class="segment-panel__icon" data-kind="${s.kind}">${icon(k.icon)}</span><span class="segment-panel__name">${k.upper}</span>${s.countdown ? `<span class="countdown-badge" aria-hidden="true">${s.countdown}</span>` : ''}</div>
      <div class="segment-panel__time"><span class="segment-panel__left num">${clock(s.segLeft)}</span><span class="segment-panel__left-label">left in segment</span></div>
      <div class="drain" aria-hidden="true"><div class="drain__bar" style="--left:${Math.round((s.segLeft / s.segLen) * 100)}%"></div></div>
      ${
        s.next
          ? `<p class="segment-panel__next"><span>Next:</span><span data-kind="${s.next.kind}">${icon(nextKind.icon, 'icon icon--sm')}</span><span>${nextKind.label}</span>·<span class="num">${s.next.target}</span>·<span class="num">${clock(s.next.sec)}</span></p>`
          : `<p class="segment-panel__next"><span>Next:</span>${icon('flag', 'icon icon--sm')}<span>Ride complete</span></p>`
      }
    </section>
    <section class="race cockpit-panel" data-race="${raceData}" aria-label="Personal best">
      <div class="race__head"><span class="race__icon">${icon(raceIcon)}</span><span class="race__words">${raceWords}</span><span class="race__delta num">${delta}</span></div>
      ${
        race.state === 'none'
          ? `<p class="race__hold">Set your first best on ${esc(route.name)}: finish the route.</p>`
          : `<div class="race__lanes" aria-hidden="true"><span>You</span><span class="race__lane race__lane--you"><i style="--at:${race.youAt}%"></i></span><span>Best</span><span class="race__lane"><i style="--at:${race.bestAt}%"></i></span></div>
      ${race.hold ? `<p class="race__hold">${race.hold}</p>` : ''}`
      }
    </section>
    <section class="thermo cockpit-panel" aria-label="Intensity"${s.intensity?.moving ? ' data-moving' : ''}>
      <span class="thermo__label" aria-hidden="true">Intensity</span>
      <button class="thermo__step" type="button" aria-label="Raise intensity"${lvl >= 10 ? ' disabled' : ''}>${icon('plus')}</button>
      <div class="thermo__tube" role="slider" tabindex="0" aria-label="Intensity" aria-orientation="vertical" aria-valuemin="1" aria-valuemax="10" aria-valuenow="${lvl}" aria-valuetext="${lvl} of 10">${levels}</div>
      <span class="thermo__bulb num" style="${heat(lvl)}" aria-hidden="true">${lvl}</span>
      <button class="thermo__step" type="button" aria-label="Lower intensity"${lvl <= 1 ? ' disabled' : ''}>${icon('minus')}</button>
      ${s.intensity?.tip ? `<span class="thermo__tip" role="status">${s.intensity.tip}</span>` : ''}
    </section>
    <div class="cockpit__bottom">
      <section class="resistance cockpit-panel" aria-label="Resistance">
        <div class="resistance__target"><span class="resistance__label">Target resistance</span><span class="resistance__value num">${s.target}</span>${s.change ? `<span class="resistance__change">${s.change}</span>` : ''}</div>
        <div class="resistance__bike"${s.bike !== s.target ? ' data-settling' : ''}><span class="resistance__label">Bike</span><span class="num">${s.bike}</span></div>
      </section>
      <span class="cockpit__spacer"></span>
      ${bottomPip}
    </div>
  </main>
  ${topPip}
  ${
    s.cue
      ? `<div class="cue" data-kind="${s.cue.kind}" role="status"><div class="cue__label" data-kind="${s.cue.kind}"><span class="cue__word">${KINDS[s.cue.kind].cue}</span>${
          s.cue.target ? `<span class="cue__target">Target resistance <span class="num">${s.cue.target}</span></span>` : ''
        }</div></div>`
      : ''
  }
  ${s.overlay ?? ''}
</div>`
}

/** The moment most ride mocks share: lap 2 of Pyramid 30, in the two-minute Work block. */
export function workMoment(over = {}) {
  return {
    elapsed: 868, kind: 'work', segLeft: 72, segLen: 120, target: 24, bike: 24, lap: 2,
    next: { kind: 'recovery', target: 12, sec: 60 },
    race: { state: 'ahead', delta: 4.2, youAt: 52, bestAt: 48 },
    stats: { watts: 286, rpm: 92, out: 214.6 },
    intensity: { level: 5 },
    ...over,
  }
}
