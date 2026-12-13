import { CatmullRomCurve3, Vector3 } from 'three';

// An interpretive northbound shoreline and inland return. X east, -Z north, metres.
const points = [
  [0, 0],
  [5, 29],
  [2, 68],
  [-10, 108],
  [-4, 154],
  [17, 205],
  [22, 262],
  [13, 313],
  [24, 365],
  [44, 410],
  [52, 480],
  [80, 533],
  [90, 582],
  [120, 626],
  [178, 670],
  [195, 723],
  [245, 770],
  [319, 801],
  [348, 840],
  [385, 872],
  [415, 927],
  [451, 957],
  [493, 984],
  [509, 1027],
  [482, 1073],
  [433, 1090],
  [371, 1072],
  [308, 1029],
  [269, 981],
  [198, 946],
  [124, 928],
  [59, 891],
  [20, 815],
  [-42, 782],
  [-94, 721],
  [-119, 645],
  [-139, 594],
  [-120, 513],
  [-149, 448],
  [-165, 387],
  [-150, 333],
  [-172, 269],
  [-206, 220],
  [-211, 147],
  [-182, 101],
  [-168, 47],
  [-129, -8],
  [-110, -51],
  [-57, -83],
  [-17, -61],
];
const curve = new CatmullRomCurve3(
  points.map(([x, y]) => new Vector3(x, 0, -y)),
  true,
);
curve.arcLengthDivisions = 5000;
export const length = curve.getLength();
const loop = (s) => (((s % length) + length) % length) / length;
export function height(s) {
  const a = loop(s) * Math.PI * 2;
  const inland = Math.max(0, Math.cos(a - 4.3)) ** 2;
  return (
    1.7 +
    0.26 * Math.sin(a * 12) +
    0.11 * Math.sin(21 * a) +
    0.14 * Math.sin(5 * a) +
    inland * (7 + 2.1 * Math.sin(a * 6) + 0.39 * Math.sin(a * 17))
  );
}
export const grade = (s) => (height(s + 2) - height(s - 2)) * 25;
export function at(s) {
  const t = loop(s),
    p = curve.getPointAt(t),
    d = curve.getTangentAt(t);
  p.y = height(s);
  const right = new Vector3(-d.z, 0, d.x);
  return {
    p,
    d,
    right,
    yaw: Math.atan2(-d.x, -d.z),
    offset: (x, y = 0) => new Vector3(p.x + right.x * x, p.y + y, p.z + right.z * x),
  };
}
export const route = Array.from({ length: 601 }, (_, i) => at((i * length) / 600).p);

export const section = (s) => {
  const t = loop(s);
  if (t < 0.238 || t > 0.945) return 'Jack Darling Park';
  if (t < 0.4) return 'Waterfront Trail';
  if (t < 0.53) return 'Richard’s Memorial Park';
  if (t < 0.78) return 'Lorne Park';
  return 'Tallgrass Prairie';
};
