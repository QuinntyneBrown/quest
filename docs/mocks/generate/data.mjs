// The cast and catalog every mock uses: the same riders, routes, sceneries, looks,
// videos and rides, taken from the Magic Patterns designs of Quest. "Today" is
// Wednesday 14 May 2025, morning. Everything here lives on the rider's device.

export const TODAY = '2025-05-14'

export const KINDS = {
  'warm-up': { label: 'Warm-up', upper: 'Warm-up', cue: 'Warm-up', icon: 'sunrise' },
  work: { label: 'Work', upper: 'Work', cue: 'Work', icon: 'flame' },
  recovery: { label: 'Recovery', upper: 'Recovery', cue: 'Recover', icon: 'waves' },
  'cool-down': { label: 'Cool-down', upper: 'Cool-down', cue: 'Cool-down', icon: 'snowflake' },
}

const W = (sec, target) => ({ kind: 'work', sec, target })
const R = (sec, target) => ({ kind: 'recovery', sec, target })

export const ROUTES = [
  {
    id: 'pyramid-30',
    name: 'Pyramid 30',
    description:
      'Short, long, short. Each lap climbs to a two-minute block at the top of the pyramid, then steps back down. A steady test you will want to beat.',
    laps: 3,
    warmUp: { kind: 'warm-up', sec: 300, target: 10 },
    lap: [W(60, 20), R(60, 12), W(120, 24), R(60, 12), W(60, 22), R(40, 12)],
    coolDown: { kind: 'cool-down', sec: 300, target: 8 },
  },
  {
    id: 'tabata-20',
    name: 'Tabata Ladder 20',
    description: 'Forty seconds hard, twenty easy, four times a lap. Quick, sharp and over before you know it.',
    laps: 3,
    warmUp: { kind: 'warm-up', sec: 240, target: 10 },
    lap: [W(40, 26), R(20, 11), W(40, 26), R(20, 11), W(40, 27), R(20, 11), W(40, 28), R(20, 11)],
    coolDown: { kind: 'cool-down', sec: 240, target: 8 },
  },
  {
    id: 'sprint-25',
    name: 'Sprint Sixes 25',
    description: 'Thirty-second sprints with long, honest recoveries, finishing each lap with a full minute on the gas.',
    laps: 2,
    warmUp: { kind: 'warm-up', sec: 300, target: 10 },
    lap: [W(30, 28), R(90, 11), W(30, 28), R(90, 11), W(30, 30), R(90, 11), W(60, 24), R(30, 11)],
    coolDown: { kind: 'cool-down', sec: 300, target: 8 },
  },
  {
    id: 'threshold-40',
    name: 'Threshold Steps 40',
    description: 'Long, steady efforts just under your limit. Four laps that reward an even pace over a fast start.',
    laps: 4,
    warmUp: { kind: 'warm-up', sec: 300, target: 10 },
    lap: [W(180, 19), R(60, 11), W(120, 22), R(90, 11)],
    coolDown: { kind: 'cool-down', sec: 300, target: 8 },
  },
  {
    id: 'long-climb-45',
    name: 'Long Climb 45',
    description: 'Three big laps of sustained climbing. Settle in, find a rhythm and keep the legs turning.',
    laps: 3,
    warmUp: { kind: 'warm-up', sec: 360, target: 10 },
    lap: [W(240, 20), R(120, 12), W(180, 23), R(120, 12)],
    coolDown: { kind: 'cool-down', sec: 360, target: 8 },
  },
]

export function timeline(route) {
  const list = [route.warmUp]
  for (let l = 0; l < route.laps; l++) list.push(...route.lap)
  list.push(route.coolDown)
  let start = 0
  return list.map((s, index) => {
    const lap = index === 0 ? 0 : index === list.length - 1 ? route.laps + 1 : Math.floor((index - 1) / route.lap.length) + 1
    const placed = { ...s, index, lap, start }
    start += s.sec
    return placed
  })
}
export const routeSeconds = (route) => timeline(route).reduce((n, s) => n + s.sec, 0)
export const routeMinutes = (route) => Math.round(routeSeconds(route) / 60)
export const routeById = (id) => ROUTES.find((r) => r.id === id)
export const workCount = (route) => route.lap.filter((s) => s.kind === 'work').length * route.laps

export const LOOKS = [
  { id: 'tall-muscular-red', build: 'muscular', height: 'tall', helmet: '#e5322b', helmetName: 'red', kit: '#1f2a33', kitName: 'charcoal' },
  { id: 'tall-slim-green', build: 'slim', height: 'tall', helmet: '#2fb45a', helmetName: 'green', kit: '#f3f1ec', kitName: 'white' },
  { id: 'short-muscular-yellow', build: 'muscular', height: 'short', helmet: '#f5c518', helmetName: 'yellow', kit: '#1d4ed8', kitName: 'blue' },
  { id: 'short-slim-white', build: 'slim', height: 'short', helmet: '#f5f5f2', helmetName: 'white', kit: '#ff501c', kitName: 'orange' },
  { id: 'tall-slim-blue', build: 'slim', height: 'tall', helmet: '#2a7de1', helmetName: 'blue', kit: '#c1fa54', kitName: 'lime' },
  { id: 'short-muscular-black', build: 'muscular', height: 'short', helmet: '#1b1f22', helmetName: 'black', kit: '#d6336c', kitName: 'pink' },
  { id: 'tall-muscular-orange', build: 'muscular', height: 'tall', helmet: '#ff7a1a', helmetName: 'orange', kit: '#0f766e', kitName: 'teal' },
  { id: 'short-slim-purple', build: 'slim', height: 'short', helmet: '#8b5cf6', helmetName: 'purple', kit: '#334155', kitName: 'slate' },
]
export const lookById = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0]
export const lookName = (l) =>
  `${l.height === 'tall' ? 'Tall' : 'Short'}, ${l.build}, ${l.helmetName} helmet, ${l.kitName} kit`

export const RIDERS = [
  { id: 'quinn', name: 'Quinn', look: 'tall-muscular-red', lastRode: 'Last rode Tue' },
  { id: 'maya', name: 'Maya', look: 'tall-slim-green', lastRode: 'Last rode today' },
  { id: 'dev', name: 'Dev', look: 'short-muscular-yellow', lastRode: 'Last rode Sat' },
  { id: 'sam', name: 'Sam', look: 'short-slim-white', lastRode: 'Last rode 12 May' },
  { id: 'ari', name: 'Ari', look: 'tall-slim-blue', lastRode: 'Last rode Sun' },
  { id: 'noor', name: 'Noor', look: 'short-muscular-black', lastRode: 'Last rode Mon' },
  { id: 'theo', name: 'Theo', look: 'tall-muscular-orange', lastRode: null },
  { id: 'lena', name: 'Lena', look: 'short-slim-purple', lastRode: 'Last rode 2 May' },
]
export const HOUSEHOLD = ['quinn', 'maya', 'dev', 'sam']
export const EVERYONE = RIDERS.map((r) => r.id)
export const riderById = (id) => RIDERS.find((r) => r.id === id)

export const SCENERIES = [
  { id: 'lakeside', name: 'Lakeside Park', place: 'Willows, rocks and a long view across the water' },
  { id: 'alpine', name: 'Alpine Pass', place: 'Meadows and granite under a summer sky' },
  { id: 'coast', name: 'Coastal Cliffs', place: 'Gorse, sea air and a lighthouse at golden hour' },
  { id: 'canyon', name: 'Desert Canyon', place: 'Red rock walls glowing at dusk' },
  { id: 'forest', name: 'Forest Trail', place: 'Old pines, ferns and morning mist' },
  { id: 'city', name: 'River City at Night', place: 'Towers and street lamps along the water' },
]
export const sceneryById = (id) => SCENERIES.find((s) => s.id === id)

// Titles and channels come from YouTube: shown as text, never as HTML.
export const VIDEOS = [
  { id: 'v1', title: 'Synthwave Sprint Mix — 60 minutes of neon', channel: 'Night Drive FM', length: '1:00:12', thumb: 'v1', url: 'https://www.youtube.com/watch?v=Hq7Lb2sWv0c' },
  { id: 'v2', title: 'Festival Main Stage Live Set', channel: 'Pulse Sessions', length: '58:40', thumb: 'v2', url: 'https://www.youtube.com/watch?v=Zt3mK9qPx1E' },
  { id: 'v3', title: 'Le Tour: the greatest mountain stages', channel: 'Cycling Archive', length: '24:18', thumb: 'v3', url: 'https://www.youtube.com/watch?v=Rt8vQm2Lk4A' },
  { id: 'v4', title: 'Live at the Roundhouse (full concert)', channel: 'Static Fold', length: '1:12:05', thumb: 'v4', url: 'https://www.youtube.com/watch?v=Bn5cW0yTr7M' },
  { id: 'v5', title: 'Lo-fi beats for the cool-down', channel: 'Rainroom', length: '3:02:44', thumb: 'v5', url: 'https://www.youtube.com/watch?v=Lf1rN8sDq3Y' },
  { id: 'v6', title: 'Dolomites 4K — virtual alpine ride', channel: 'Scenic Spin', length: '41:27', thumb: null, url: 'https://www.youtube.com/watch?v=Dm4uP6tWx2K' },
]

function ride(id, rider, route, date, workKJ, extra = {}) {
  const r = routeById(route)
  return {
    id, rider, route, date, workKJ,
    outputKJ: Math.round(workKJ * 1.62 * 10) / 10,
    durationSec: routeSeconds(r),
    intensity: 'Intensity 5',
    scenery: 'lakeside',
    ...extra,
  }
}

export const RIDES = [
  ride('q1', 'quinn', 'pyramid-30', '2025-04-08T07:12', 164.2),
  ride('q2', 'quinn', 'pyramid-30', '2025-04-15T07:05', 171.0, { scenery: 'alpine' }),
  ride('q3', 'quinn', 'pyramid-30', '2025-04-22T18:40', 176.8, { intensity: 'Intensity 6' }),
  ride('q4', 'quinn', 'threshold-40', '2025-05-01T07:20', 221.5, { scenery: 'forest' }),
  ride('q5', 'quinn', 'pyramid-30', '2025-05-03T08:02', 182.0, { intensity: 'Intensity 5 → 7 at 12:30' }),
  ride('q6', 'quinn', 'tabata-20', '2025-05-06T19:15', 112.4, { scenery: 'city' }),
  ride('q7', 'quinn', 'pyramid-30', '2025-05-10T07:30', 96.3, { endedEarly: true, durationSec: 1062, outputKJ: 141.2 }),
  ride('q8', 'quinn', 'tabata-20', '2025-05-12T18:55', 118.9, { scenery: 'city', intensity: 'Intensity 6' }),
  ride('q9', 'quinn', 'pyramid-30', '2025-05-13T07:08', 179.1, { scenery: 'coast' }),
  ride('m1', 'maya', 'pyramid-30', '2025-05-09T06:45', 196.4),
  ride('m2', 'maya', 'threshold-40', '2025-04-28T06:50', 240.3),
  ride('m3', 'maya', 'tabata-20', '2025-05-02T06:40', 104.0),
  ride('d1', 'dev', 'pyramid-30', '2025-04-20T20:10', 171.3),
  ride('d2', 'dev', 'tabata-20', '2025-05-04T20:00', 110.2),
  ride('d3', 'dev', 'sprint-25', '2025-05-11T20:05', 120.4),
  ride('s1', 'sam', 'pyramid-30', '2025-04-26T17:30', 158.9),
  ride('s2', 'sam', 'threshold-40', '2025-05-05T17:20', 230.1),
  ride('s3', 'sam', 'sprint-25', '2025-05-08T17:35', 116.0),
  ride('a1', 'ari', 'pyramid-30', '2025-04-18T09:00', 188.7),
  ride('n1', 'noor', 'pyramid-30', '2025-04-30T12:10', 201.2),
  ride('t1', 'theo', 'pyramid-30', '2025-05-07T21:00', 149.5),
  ride('l1', 'lena', 'pyramid-30', '2025-05-02T07:45', 182.0),
]

export const counted = (r) => !r.endedEarly

export function bestFor(rider, route) {
  let best = null
  for (const r of RIDES) {
    if (r.rider !== rider || r.route !== route || !counted(r)) continue
    if (!best || r.workKJ > best.workKJ) best = r
  }
  return best
}

/** One row per rider, highest best first; a tie goes to whoever set it first (L2-031). */
export function leaderboard(route, riders = HOUSEHOLD) {
  return riders
    .map((id) => ({ rider: riderById(id), ride: bestFor(id, route) }))
    .filter((x) => x.ride)
    .sort((a, b) => b.ride.workKJ - a.ride.workKJ || a.ride.date.localeCompare(b.ride.date))
    .map((x, i) => ({ ...x, place: i + 1 }))
}

export const ridesFor = (rider, route) =>
  RIDES.filter((r) => r.rider === rider && (!route || r.route === route)).sort((a, b) => a.date.localeCompare(b.date))

export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const day = (iso) => {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00Z')
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}
export const longDay = (iso) => {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00Z')
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}
export const when = (iso) => {
  const d = new Date(iso.slice(0, 10) + 'T12:00:00Z')
  const days = Math.round((new Date(TODAY + 'T12:00:00Z') - d) / 86400000)
  const time = iso.slice(11, 16)
  if (days === 0) return `Today, ${time}`
  if (days === 1) return `Yesterday, ${time}`
  if (days < 7) return `${DAYS[d.getUTCDay()]}, ${time}`
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${time}`
}
export const clock = (sec) => {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
export const kj = (n) => n.toFixed(1)
