import { route, at, length, height } from './route.js';
import { bank } from './terrain.js';
const tau = 2 * Math.PI;
const points = route.map((p) => [p.x, p.z]);
const coast = [];
for (let i = -132; i <= 1300; i += 6) {
  const p = at(i).offset(bank(i) + 15 + 7 * Math.sin(i / 28));
  coast.push([p.x, p.z]);
}
const trail = new Path2D();
for (const [x, y] of points) trail.lineTo(x, y);
const shoreline = new Path2D();
shoreline.moveTo(-3000, 2900);
for (const [x, y] of coast) shoreline.lineTo(x, y);
shoreline.lineTo(700, -1220);
shoreline.lineTo(2400, -1500);
shoreline.lineTo(3000, 2900);
shoreline.closePath();
function context(canvas) {
  const w = (canvas.width = canvas.offsetWidth * 2),
    h = (canvas.height = canvas.offsetHeight * 2);
  const c = canvas.getContext('2d');
  c.scale(2, 2);
  return { c, w: w / 2, h: h / 2 };
}
function streetMap() {
  // Cache the entire cartographic layer. The moving inset crops it without re-drawing roads.
  const tex = document.createElement('canvas');
  tex.width = 3100;
  tex.height = 3060;
  const c = tex.getContext('2d');
  c.translate(1410, 2040);
  c.fillStyle = '#a4b39a';
  c.fillRect(-1410, -2040, 3100, 3060);
  c.lineCap = c.lineJoin = 'round';
  let seed = 127;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const stroke = (path, width, col) => {
    c.lineWidth = width;
    c.strokeStyle = col;
    c.stroke(path);
  };
  function road(path, width = 6) {
    stroke(path, width + 3, '#879e8f');
    stroke(path, width, '#dae1ce');
  }
  for (let i = 0; i < 4400; i++) {
    const x = 2300 * rnd() - 900,
      y = 2700 * rnd() - 1850;
    c.fillStyle = rnd() > 0.4 ? '#929f8a' : '#b9bca2';
    c.fillRect(x, y, rnd() * 27 + 6, rnd() * 9 + 6);
  }
  c.save();
  c.rotate(0.42);
  for (let x = -1200; x <= 1100; x += 104 + rnd() * 90) {
    const p = new Path2D();
    p.moveTo(x, -2250);
    for (let y = -2000; y < 1300; y += 190) p.lineTo(x + rnd() * 50, y);
    road(p);
  }
  for (let y = -2100; y < 1100; y += 135 + rnd() * 110) {
    const p = new Path2D();
    p.moveTo(-1300, y);
    for (let x = -1120; x < 1800; x += 130) p.lineTo(x, y + rnd() * 30);
    road(p, 8);
  }
  c.restore();
  const main = new Path2D('M-900 520 Q-580 150 -394 -355 Q-275 -675 75 -1070 T970 -1850');
  road(main, 20);
  c.fillStyle = '#679469';
  stroke(trail, 182, '#729967');
  c.fill(trail);
  for (let i = 0; i < 1500; i++) {
    const [x, y] = points[Math.floor(rnd() * points.length)];
    c.fillStyle = rnd() < 0.4 ? '#487e574c' : '#32683e38';
    c.beginPath();
    c.arc(x + rnd() * 165 - 85, y + rnd() * 120 - 60, 7 + 30 * rnd(), 0, tau);
    c.fill();
  }
  for (const s of [120, 790, 990, 1700, 1850, 2250, 2470, 2740, 2980]) {
    const p = at(s).p;
    const path = new Path2D();
    path.moveTo(p.x, p.z);
    path.bezierCurveTo(p.x - 180, p.z - 50, p.x - 100, p.z - 120, p.x - 390, p.z - 155);
    road(path, 7);
  }
  stroke(shoreline, 20, '#a6ba82');
  stroke(shoreline, 8, '#ddd6a6');
  const blue = c.createLinearGradient(0, -500, 560, -200);
  blue.addColorStop(0, '#46949f');
  blue.addColorStop(1, '#245772');
  c.fillStyle = blue;
  c.fill(shoreline);
  stroke(shoreline, 4, '#77b8b6');
  return tex;
}
let base;
export function drawMap(canvas, s, overview = false) {
  const { c, w, h } = context(canvas);
  const { p, d } = at(s);
  const scale = overview ? Math.min(h / 1070, w / 1490) : Math.max(0.26, w / 720);
  const theta = overview ? 0.6 : 0.38;
  base ??= streetMap();
  c.save();
  c.translate(w * 0.5, h * (overview ? 0.5 : 0.57));
  c.rotate(theta);
  c.scale(scale, scale);
  c.translate(overview ? -149 : -p.x, overview ? 512 : -p.z);
  c.drawImage(base, -1410, -2040);
  c.lineCap = c.lineJoin = 'round';
  const stroke = (path, width, col) => {
    c.lineWidth = width / scale;
    c.strokeStyle = col;
    c.stroke(path);
  };
  stroke(trail, 8, '#142829ba');
  stroke(trail, 4.5, '#c1fa54');
  const done = new Path2D();
  const lap = s % length;
  if (lap > 0) {
    for (let i = 0; i < points.length - 1 && i <= (lap * 600) / length; i++)
      done.lineTo(...points[i]);
    done.lineTo(p.x, p.z);
    stroke(done, 4.5, '#fffef2');
  }
  c.translate(p.x, p.z);
  c.scale(1 / scale, 1 / scale);
  c.rotate(Math.atan2(d.x, -d.z));
  c.fillStyle = '#192a33a6';
  c.beginPath();
  c.arc(0, 0, 16, 0, tau);
  c.fill();
  const arrow = new Path2D('M0 -12 L9 9 L0 5 L-9 9 Z');
  c.lineWidth = 3;
  c.strokeStyle = '#152b37';
  c.stroke(arrow);
  c.fillStyle = 'white';
  c.fill(arrow);
  c.restore();
  if (overview) {
    c.fillStyle = '#ffffffdd';
    c.font = 'italic 15px Georgia';
    c.fillText('Lake Ontario', w * 0.53, h * 0.83);
    c.font = 'bold 10px Inter';
    c.fillStyle = '#284c38';
    c.fillText('LORNE PARK', w * 0.12, h * 0.2);
  } else {
    c.font = 'italic 11px Georgia';
    c.textAlign = 'right';
    c.fillStyle = '#f1ffffcd';
    if (lap < 1030 || lap > 2940) c.fillText('Lake Ontario', w - 10, h - 12);
  }
}

export function profile(canvas, s) {
  const { c, w, h } = context(canvas);
  const curve = new Path2D();
  for (let i = 0; i <= w; i++) curve.lineTo(i, h - 4 - (height((i * length) / w) * (h - 10)) / 11);
  c.strokeStyle = '#d5f99a';
  c.lineWidth = 1.5;
  c.stroke(curve);
  curve.lineTo(w, h);
  curve.lineTo(0, h);
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#c1fa5480');
  shade.addColorStop(1, '#c1fa5410');
  c.fillStyle = shade;
  c.fill(curve);
  c.fillStyle = 'white';
  c.fillRect(((s % length) * w) / length, 0, 2, h);
}
