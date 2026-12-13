import {
  createElement,
  Gauge,
  Route,
  Mountain,
  Timer,
  Zap,
  Heart,
  RefreshCw,
  TrendingUp,
  MapPin,
  Maximize2,
  Plus,
  Minus,
  Camera,
  VolumeX,
  Volume2,
  Play,
  Pause,
  Maximize,
  Minimize,
  Ellipsis,
  Target,
  ChevronRight,
  X,
  Flag,
  Keyboard,
  Settings2,
  RotateCcw,
  Check,
  ChartNoAxesCombined,
} from 'lucide';
import { createWorld } from './world.js';
import { drawMap, profile } from './map.js';
import { grade, section, length } from './route.js';
import {
  clamp,
  duration,
  progress,
  power,
  powerZone,
  paceTime,
  interval,
  step,
  newRide,
  readBook,
  writeBook,
  week,
} from './ride.js';
import { createSound } from './sound.js';

const icons = {
  Gauge,
  Route,
  Mountain,
  Timer,
  Zap,
  Heart,
  RefreshCw,
  TrendingUp,
  MapPin,
  Maximize2,
  Plus,
  Minus,
  Camera,
  VolumeX,
  Volume2,
  Play,
  Pause,
  Maximize,
  Minimize,
  Ellipsis,
  Target,
  ChevronRight,
  X,
  Flag,
  Keyboard,
  Settings2,
  RotateCcw,
  Check,
  ChartNoAxesCombined,
};
const $ = (id) => document.getElementById(id);
const node = (name) => createElement(icons[name], { 'aria-hidden': 'true' });
const iconize = () =>
  document.querySelectorAll('[data-i]').forEach((el) => el.replaceWith(node(el.dataset.i)));
const show = (id, value) => {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
};
const book = readBook(),
  settings = book.settings;
const sheet = $('sheet');
let ride = newRide(),
  world,
  sound,
  muted = true,
  boost = false,
  active = false,
  beforeDialog = false,
  finished = false;
let last = 0,
  stamp = 0,
  raf = 0,
  timer = 0,
  dirty = true,
  slowFrames = 0,
  scaled = false;
const cameras = ['Chase', 'First person', 'Wide chase'];
function toast(text) {
  clearTimeout(timer);
  show('toast', text);
  timer = setTimeout(() => show('toast', ''), 2200);
}
function refresh() {
  const { distance: s, watts, rpm, bpm, speed, time, level, climb } = ride;
  const { zone, position } = powerZone(watts, settings.ftp);
  const ratio = progress(ride, settings);
  $('sprint').setAttribute('aria-pressed', String(boost || ride.burst > time));
  show('speed', (speed * 3.6).toFixed(1));
  show('distance', (s / 1000).toFixed(2));
  show('time', duration(time));
  show('climb', Math.floor(climb));
  show('grade', grade(s).toFixed(1) + '%');
  show('place', section(s));
  show('watts', Math.round(watts));
  show('rpm', Math.round(rpm));
  show('bpm', Math.round(bpm));
  show('level', level);
  show('zone', 'Z' + zone);
  $('zone').style.color = getComputedStyle($('zones').children[zone - 1]).getPropertyValue(
    '--zone',
  );
  $('zones').style.setProperty('--position', position + '%');
  $('down').disabled = level <= 1;
  $('up').disabled = level >= 32;
  $('goal').style.setProperty('--value', Math.min(100, ratio * 100) + '%');
  show('goalLabel', ratio >= 1 ? 'Goal reached' : 'Ride goal');
  show('progress', settings.unit === 'km' ? (s / 1000).toFixed(2) : Math.floor(time / 60));
  show('goalText', '/ ' + settings.goal + ' ' + settings.unit);
  if (ratio >= 1 && !ride.goalHit && !sheet.open) {
    ride.goalHit = true;
    toast('Ride goal reached!');
  }
  $('coach').hidden = settings.mode === 'free';
  if (settings.mode === 'trial') {
    const gap = ride.distance - ride.pace * ride.time;
    $('coach').children[0].textContent = 'Beat ' + duration(length / ride.pace);
    $('coach').children[1].textContent = ride.time
      ? Math.abs(gap).toFixed(1) + ' m ' + (gap >= 0 ? 'ahead' : 'behind')
      : 'One lap · ' + (ride.pace * 3.6).toFixed(1) + ' km/h';
  } else if (settings.mode === 'intervals') {
    const cue = interval(time);
    $('coach').children[0].textContent =
      cue.title + '  ·  ' + duration(Math.ceil(Math.max(0, (cue.index + 1) * 60 - time)));
    $('coach').children[1].textContent = 'Resistance ' + cue.level;
  }
  drawMap($('mini'), s);
}
function frame(now) {
  const dt = last ? Math.min(0.5, (now - last) / 1000) : 0;
  last = now;
  if (active) {
    step(ride, settings, dt, boost);
    if (settings.mode === 'trial' && ride.distance >= length) {
      ride.time -= (ride.distance - length) / ride.speed;
      ride.distance = length;
      finish();
    } else if (settings.mode === 'intervals' && ride.time >= 480) {
      finish();
    }
    if (dt > 0.043) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 38 && !scaled) {
      world.resize(0.76);
      scaled = true;
    }
    dirty = true;
    if (now - stamp >= 140) {
      stamp = now;
      refresh();
      sound?.update(!muted, ride);
    }
  }
  if (dirty) {
    world.draw(ride);
    dirty = false;
  }
  raf = active ? requestAnimationFrame(frame) : 0;
}
function redraw() {
  dirty = true;
  if (world && !raf) raf = requestAnimationFrame(frame);
}
function running(value) {
  active = value;
  boost = false;
  last = 0;
  const label = active ? 'Pause' : ride.time ? 'Resume' : 'Start ride';
  $('play').replaceChildren(
    node(active ? 'Pause' : 'Play'),
    Object.assign(document.createElement('span'), { textContent: label }),
  );
  $('play').title = label + ' (Space)';
  $('play').setAttribute('aria-label', label);
  if (!muted && active) sound?.play();
  sound?.update(!muted && active, ride);
  redraw();
  refresh();
}

function closeSheet(resume = beforeDialog) {
  sheet.close();
  beforeDialog = false;
  running(resume);
}
function panel(title, html, locked = false) {
  if (!sheet.open) {
    beforeDialog = active;
    running(false);
    sheet.showModal();
  }
  show('heading', title);
  $('close').hidden = locked;
  $('content').innerHTML = html;
  iconize();
  sheet.scrollTop = 0;
  (locked ? $('content').querySelector('button') : $('close')).focus({ preventScroll: true });
}
const action = (id, label, icon, primary = false) =>
  '<button id="' +
  id +
  '" class="' +
  (primary ? 'primary' : 'link') +
  '"><i data-i="' +
  icon +
  '"></i>' +
  label +
  (primary ? '' : '<i data-i="ChevronRight"></i>') +
  '</button>';
const stat = (title, value) => '<div><span class="label">' + title + '</span>' + value + '</div>';
function weekHTML() {
  const days = week(book.rides);
  const count = days.filter((d) => d.done).length;
  return (
    '<hr><div class="row"><h3>This week</h3><b>' +
    count +
    ' / ' +
    settings.weekly +
    ' days</b></div><div class="week">' +
    days
      .map(
        (d) =>
          '<span class="' +
          (d.today ? 'today ' : '') +
          (d.done ? 'done' : '') +
          '" aria-label="' +
          d.name +
          (d.done ? ' ridden' : '') +
          '">' +
          (d.done ? '✓' : d.name) +
          '</span>',
      )
      .join('') +
    '</div>'
  );
}
function historyHTML() {
  if (!book.rides.length) return '';
  const best = book.rides.some((r) => r.trial)
    ? '<p class="best">Fastest challenge lap · ' + duration(paceTime(book.rides, length)) + '</p>'
    : '';
  return (
    '<hr><h3>Recent rides</h3>' +
    best +
    book.rides
      .slice(0, 5)
      .map(
        (r) =>
          '<div class="row"><span>' +
          new Date(r.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
          '</span><b>' +
          (r.distance / 1000).toFixed(2) +
          ' km</b><span>' +
          duration(r.time) +
          '</span><span>' +
          Number(r.output).toFixed(1) +
          ' kJ</span></div>',
      )
      .join('')
  );
}
function goals() {
  panel(
    'Ride goals',
    '<form id="targets"><label>Track by<select name="unit"><option value="km">Distance (km)</option><option value="min">Time (minutes)</option></select></label><label>Target<input name="goal" type="number" min="0.1" max="999" step="0.1" required></label><label>Ride days per week<input name="weekly" type="number" min="1" max="7" required></label><button class="primary" type="submit">Save goals</button></form>' +
      weekHTML() +
      '<p>Finish and save a simulation to count a ride day on this device.</p>' +
      historyHTML(),
  );
  const form = $('targets');
  for (const k of ['unit', 'goal', 'weekly']) form.elements[k].value = settings[k];
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    settings.unit = data.get('unit');
    settings.goal = Number(data.get('goal'));
    settings.weekly = Number(data.get('weekly'));
    ride.goalHit = false;
    closeSheet();
    toast(writeBook(book) ? 'Goals saved' : 'Goals set for this session');
  };
}
function routeInfo() {
  panel(
    'Waterfront loop',
    '<canvas height="225" id="routeMap" aria-label="Loop around Jack Darling Park and Lorne Park"></canvas><div class="row"><b>Lap ' +
      (1 + Math.floor(ride.distance / length)) +
      '</b><span>' +
      ((length - (ride.distance % length)) / 1000).toFixed(2) +
      ' km to go</span></div><canvas id="profile" height="54" aria-label="Elevation profile"></canvas><p>A ' +
      (length / 1000).toFixed(2) +
      ' km interpretation of Mississauga’s lakeshore, from Jack Darling toward Richard’s Memorial Park and back through Lorne Park.</p>' +
      action('backRide', 'Back to ride', 'Route', true),
  );
  $('routeMap').style.height = '225px';
  $('profile').style.height = '54px';
  drawMap($('routeMap'), ride.distance, true);
  profile($('profile'), ride.distance);
  $('backRide').onclick = () => closeSheet();
}
function workout() {
  panel(
    'Workout',
    '<form id="plan"><label>Session<select name="mode"><option value="free">Free ride</option><option value="intervals">8 min intervals</option><option value="trial">Pace challenge</option></select></label><p id="planInfo"></p><label>Cadence (rpm)<input name="cadence" type="number" min="45" max="125" required></label><label>Threshold power (W)<input name="ftp" type="number" min="50" max="600" required></label><p>Cadence drives simulated power. Threshold power sets your zone colours.</p><button class="primary" type="submit">Apply workout</button></form>',
  );
  const form = $('plan');
  for (const k of ['mode', 'cadence', 'ftp']) form.elements[k].value = settings[k];
  const describe = () => {
    const reset = form.elements.mode.value !== settings.mode && ride.time > 0;
    show(
      'planInfo',
      (form.elements.mode.value === 'trial'
        ? 'Race the blue rider for one lap. The first target is 30 km/h. After you save a full lap, the pace matches your best time.'
        : form.elements.mode.value === 'free'
          ? 'Set resistance at your own pace.'
          : 'One minute to warm up, three rounds of one minute hard and one easy, then one minute to cool down. Resistance changes automatically.') +
        (reset ? ' Changing sessions will reset this unsaved ride.' : ''),
    );
  };
  form.elements.mode.onchange = describe;
  describe();
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (settings.mode !== data.get('mode')) ride = newRide();
    settings.mode = data.get('mode');
    settings.ftp = Number(data.get('ftp'));
    settings.cadence = Number(data.get('cadence'));
    ride.rpm = settings.cadence;
    ride.pace = settings.mode === 'trial' ? length / paceTime(book.rides, length) : 0;
    if (settings.mode === 'intervals' && !ride.time) ride.level = interval(0).level;
    if (!ride.time) ride.watts = power(ride.level, ride.rpm);
    writeBook(book);
    closeSheet();
    toast('Workout updated');
  };
}
function menu() {
  panel(
    ride.time ? 'Ride paused' : 'Ride menu',
    action('resume', ride.time ? 'Resume ride' : 'Start ride', 'Play', true) +
      action('workout', 'Workout', 'ChartNoAxesCombined') +
      action('goals', 'Goals and weekly progress', 'Target') +
      action('route', 'Route and elevation', 'Route') +
      action('keys', 'Controls', 'Keyboard') +
      (ride.time ? action('finish', 'Finish ride', 'Flag') : '') +
      '<p>Simulated bike and sensor readings. No trainer is connected.</p>',
  );
  $('resume').onclick = () => closeSheet(true);
  $('workout').onclick = workout;
  $('goals').onclick = goals;
  $('route').onclick = routeInfo;
  $('keys').onclick = () =>
    panel(
      'Controls',
      [
        ['Start or pause', 'Space'],
        ['Resistance', '↑  ↓'],
        ['Move across trail', '←  →'],
        ['Sprint', 'Hold S'],
        ['Camera', 'C'],
        ['Sound', 'M'],
        ['Full screen', 'F'],
        ['Ride menu', 'Esc'],
      ]
        .map(([title, key]) => '<div class="row">' + title + '<kbd>' + key + '</kbd></div>')
        .join('') +
        '<hr><p>The bike follows the trail. Tap power to sprint for six seconds, use the resistance buttons to change effort, or tap the map to see the whole loop.</p>',
    );
  if ($('finish')) $('finish').onclick = finish;
}
function finish() {
  finished = true;
  const trial = settings.mode === 'trial' && ride.distance >= length;
  const summary = {
    trial,
    date: Date.now(),
    distance: ride.distance,
    time: ride.time,
    output: ride.output,
    climb: ride.climb,
  };
  const avg = Math.round((ride.output * 1000) / Math.max(0.01, ride.time));
  const zones =
    '<div class="row"><h3>Time in power zones</h3><b>' +
    Math.floor(ride.climb) +
    ' m climbed</b></div><div class="distribution">' +
    ride.zoneSeconds
      .map(
        (seconds, i) =>
          '<div><span>Z' +
          (i + 1) +
          '</span><meter min="0" max="' +
          ride.time +
          '" value="' +
          seconds +
          '"></meter><small>' +
          duration(seconds) +
          '</small></div>',
      )
      .join('') +
    '</div>';
  const headline = trial
    ? ride.time < paceTime(book.rides, length)
      ? 'Pace rider beaten'
      : 'Lap complete'
    : 'Ride summary';
  const result = trial
    ? '<p class="best">Pace rider ' +
      duration(paceTime(book.rides, length)) +
      ' · ' +
      Math.abs(ride.time - paceTime(book.rides, length)).toFixed(1) +
      ' s ' +
      (ride.time <= paceTime(book.rides, length) ? 'ahead' : 'behind') +
      '</p>'
    : '';
  panel(
    headline,
    result +
      '<div class="stats">' +
      stat('Distance', (ride.distance / 1000).toFixed(2) + ' km') +
      stat('Time', duration(ride.time)) +
      stat('Output', ride.output.toFixed(1) + ' kJ') +
      stat('Avg power', avg + ' W') +
      '</div>' +
      zones +
      '<p>' +
      Math.floor(progress(ride, settings) * 100) +
      '% of your ' +
      settings.goal +
      ' ' +
      settings.unit +
      ' goal</p>' +
      action('saveRide', 'Save simulation', 'Check', true) +
      action('keep', 'Keep riding', 'Play') +
      action('discard', 'Discard ride', 'RotateCcw'),
    true,
  );
  $('saveRide').onclick = () => {
    book.rides = [summary, ...book.rides].slice(0, 180);
    const saved = writeBook(book);
    const photo = window.RIDE_ASSETS?.['photos/skyline.jpg'] || './photos/skyline.jpg';
    panel(
      saved ? 'Ride saved' : 'Ride complete',
      '<img class="banner" alt="Toronto skyline at sunrise by Joe deSousa" src="' +
        photo +
        '">' +
        weekHTML() +
        '<p>' +
        (saved
          ? 'This simulation counts toward your weekly goal on this device.'
          : 'Local storage is unavailable. This ride will only appear until you close this page.') +
        '</p>' +
        action('again', 'New ride', 'RotateCcw', true),
      true,
    );
    $('again').onclick = reset;
  };
  $('keep').onclick = () => {
    if (trial || (ride.time >= 480 && settings.mode === 'intervals')) {
      settings.mode = 'free';
      ride.pace = 0;
    }
    finished = false;
    closeSheet(true);
  };
  $('discard').onclick = () => {
    panel(
      'Discard ride?',
      '<p>This simulation won’t count toward your week.</p>' +
        action('confirm', 'Discard and reset', 'RotateCcw') +
        action('review', 'Back to summary', 'Flag', true),
      true,
    );
    $('confirm').onclick = reset;
    $('review').onclick = finish;
  };
}
function reset() {
  finished = false;
  ride = newRide();
  ride.rpm = settings.cadence;
  ride.pace = settings.mode === 'trial' ? length / paceTime(book.rides, length) : 0;
  if (settings.mode === 'intervals') ride.level = 9;
  ride.watts = power(ride.level, ride.rpm);
  if (sheet.open) closeSheet(false);
  else running(false);
}
function resistance(delta) {
  ride.level = clamp(ride.level + delta, 1, 32);
  if (!ride.time) ride.watts = power(ride.level, ride.rpm);
  refresh();
}
function camera() {
  ride.view = (ride.view + 1) % 3;
  toast(cameras[ride.view]);
  redraw();
}
function audio() {
  try {
    if (!sound) sound = createSound();
    muted = !muted;
    if (!muted) sound.play();
    $('audio').replaceChildren(node(muted ? 'VolumeX' : 'Volume2'));
    $('audio').setAttribute('aria-pressed', String(!muted));
    sound.update(!muted && active, ride);
    toast(muted ? 'Sound off' : 'Ride sounds on');
  } catch {
    toast('Audio unavailable');
  }
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast('Full screen unavailable here');
  }
}
function controls() {
  const handlers = {
    sprint: () => {
      if (!active) running(true);
      const end = ride.burst > ride.time;
      ride.burst = end ? 0 : ride.time + 6;
      toast(end ? 'Sprint ended' : 'Sprint · 6 seconds');
    },
    down: () => resistance(-1),
    up: () => resistance(1),
    camera,
    audio,
    map: routeInfo,
    goal: goals,
    menu,
    play: () => running(!active),
    full: fullscreen,
    close: () => closeSheet(),
  };
  for (const [key, handler] of Object.entries(handlers)) $(key).onclick = handler;
  sheet.oncancel = (e) => {
    e.preventDefault();
    if (!finished) closeSheet();
  };
  document.onfullscreenchange = () => {
    $('full').replaceChildren(node(document.fullscreenElement ? 'Minimize' : 'Maximize'));
    $('full').setAttribute(
      'aria-label',
      document.fullscreenElement ? 'Exit full screen' : 'Full screen',
    );
  };
  document.onkeydown = (e) => {
    if (sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ' && e.target.matches('button:focus-visible') && e.target.id !== 'play') return;
    if (['arrowup', 'arrowdown'].includes(k)) resistance(k === 'arrowup' ? 1 : -1);
    else if (['arrowleft', 'arrowright'].includes(k)) {
      ride.lane = clamp(ride.lane + (k === 'arrowleft' ? -0.28 : 0.28), -0.76, 1.26);
      if (!active) {
        ride.steer = ride.lane;
        redraw();
      }
    } else if (k === 's') boost = true;
    else if (!e.repeat) {
      const fn = { c: camera, m: audio, f: fullscreen, escape: menu, ' ': handlers.play }[k];
      if (!fn) return;
      fn();
    }
    e.preventDefault();
  };
  document.onkeyup = (e) => {
    if (e.key.toLowerCase() === 's') boost = false;
  };
  window.onblur = () => {
    boost = false;
  };
  window.onresize = () => {
    world.resize();
    refresh();
    redraw();
  };
  document.onvisibilitychange = () => {
    if (document.hidden && active) {
      running(false);
      toast('Ride paused');
    }
  };
  window.addEventListener(
    'pagehide',
    (e) => {
      if (e.persisted) return;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      world.dispose();
      sound?.close();
    },
    { once: true },
  );
}
function error(e) {
  console.error(e);
  if (raf) cancelAnimationFrame(raf);
  $('loading').hidden = false;
  $('loading').innerHTML =
    '<b>Ride unavailable</b><span>Use Chrome or Edge with WebGL 2 enabled.</span><button class="primary" id="retry">Reload</button>';
  $('retry').onclick = () => location.reload();
}
async function start() {
  iconize();
  $('world').addEventListener('webglcontextlost', error);
  world = await createWorld($('world'));
  reset();
  world.draw(ride);
  $('play').disabled = false;
  $('loading').hidden = true;
  controls();
}
start().catch(error);
