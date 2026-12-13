import { grade, height } from './route.js';
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
export const two = (n) => String(Math.floor(n)).padStart(2, '0');
export const duration = (s) =>
  (s >= 3600 ? two(s / 3600) + ':' : '') + two((s / 60) % 60) + ':' + two(s % 60);
export const defaults = { goal: 5, unit: 'km', weekly: 3, cadence: 86, mode: 'free', ftp: 250 };
export function newRide() {
  return {
    time: 0,
    distance: 0,
    climb: 0,
    output: 0,
    watts: 184,
    bpm: 138,
    rpm: 86,
    speed: 8.18,
    level: 12,
    crank: 1,
    view: 0,
    steer: 0,
    lane: 0,
    zoneSeconds: [0, 0, 0, 0, 0, 0],
    goalHit: false,
    burst: 0,
    phase: -1,
    pace: 0,
  };
}
export function powerZone(watts, ftp) {
  const ranges = [0, 0.55, 0.75, 0.9, 1.05, 1.2, 1.7];
  const ratio = watts / ftp;
  const z = ranges.slice(1, 6).filter((v) => ratio > v).length;
  const frac = clamp((ratio - ranges[z]) / (ranges[z + 1] - ranges[z]), 0, 1);
  return { zone: z + 1, position: clamp(((z + frac) * 100) / 6, 1, 99) };
}
export function progress(state, settings) {
  return (settings.unit === 'km' ? state.distance / 1000 : state.time / 60) / settings.goal;
}
export function interval(t) {
  const index = Math.floor(t / 60);
  if (index < 1) return { index: 0, title: 'Warm up', level: 9 };
  if (index >= 7) return { index: 7, title: 'Cool down', level: 7 };
  return index % 2
    ? { index, title: 'Push ' + Math.ceil(index / 2) + '/3', level: 16 }
    : { index, title: 'Recover', level: 8 };
}
export const power = (level, rpm) => (22 + level * 13.45) * (rpm / 86) ** 1.6;
export function step(state, settings, seconds, boost = false) {
  if (settings.mode === 'intervals') {
    const cue = interval(state.time);
    if (cue.index !== state.phase) {
      state.level = cue.level;
      state.phase = cue.index;
    }
  }
  while (seconds > 0) {
    const dt = Math.min(seconds, 0.05);
    seconds -= dt;
    state.time += dt;
    const t = state.time;
    const drift = (current, goal, lag) => current + (goal - current) * (1 - Math.exp(-dt / lag));
    const target =
      settings.cadence +
      2.2 * Math.sin(t * 0.68) +
      1.43 * Math.sin(t * 0.39) +
      (boost || t < state.burst ? 24 : 0);
    state.rpm = drift(state.rpm, target, 0.72);
    state.watts = drift(state.watts, power(state.level, state.rpm), 1.05);
    state.bpm = drift(state.bpm, Math.min(188, 87 + 0.27 * state.watts), 11);
    state.zoneSeconds[powerZone(state.watts, settings.ftp).zone - 1] += dt;
    state.output += (state.watts * dt) / 1000;
    // Wheel power balances aerodynamic drag, rolling resistance and gravity.
    const mass = 83,
      v = state.speed,
      g = 9.81,
      slope = grade(state.distance) * 0.01;
    const force =
      (state.watts * 0.966) / Math.max(1.7, v) -
      0.5 * 1.225 * 0.37 * v * v -
      mass * g * (0.005 + slope);
    state.speed = clamp(v + (force / mass) * dt, 0.65, 22);
    const from = height(state.distance);
    state.distance += dt * state.speed;
    state.climb += Math.max(0, height(state.distance) - from);
    state.crank += (dt * state.rpm * Math.PI) / 30;
    state.steer = drift(state.steer, state.lane, 0.4);
  }
}
export function paceTime(rides, metres) {
  const best = rides
    .filter((r) => r.trial && r.distance >= metres)
    .reduce((t, r) => Math.min(t, r.time), Infinity);
  return Number.isFinite(best) ? best : (metres * 3.6) / 30;
}

const key = 'quest.ride.simulation.v1';
export function readBook() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    const settings = { ...defaults };
    for (const key of ['cadence', 'weekly', 'ftp', 'goal']) {
      const value = data.settings?.[key];
      if (Number.isFinite(value) && value > 0) settings[key] = value;
    }
    if (data.settings?.unit === 'min') settings.unit = 'min';
    if (['intervals', 'trial'].includes(data.settings?.mode)) settings.mode = data.settings.mode;
    const rides = Array.isArray(data.rides)
      ? data.rides
          .filter(
            (r) => r && [r.time, r.distance, r.output, r.date].every(Number.isFinite) && r.time > 0,
          )
          .slice(0, 180)
      : [];
    return { settings, rides };
  } catch {
    return { settings: { ...defaults }, rides: [] };
  }
}
export function writeBook(book) {
  try {
    localStorage.setItem(key, JSON.stringify(book));
    return true;
  } catch {
    return false;
  }
}
export function week(rides) {
  const now = new Date(),
    monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(day.getDate() + i);
    const sameDay = (t) => new Date(t).toDateString() === day.toDateString();
    return {
      today: sameDay(now),
      done: rides.some((r) => sameDay(r.date)),
      name: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i],
    };
  });
}
