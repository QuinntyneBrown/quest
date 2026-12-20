import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  Quaternion,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import type { Disposables } from './disposables';

// Same contact points as the seated Blender rig. The bike faces local -Z.
export const bracket = new Vector3(0, 0.28, 0.09);
const up = new Vector3(0, 1, 0);
const ink = 0x171c21,
  steel = 0x8795a1,
  rubber = 0x101213;
type Point = [number, number, number];

/** Bake each rigid assembly into one draw, including the colour of each part. */
class Parts {
  private readonly shapes: BufferGeometry[] = [];
  private paint(shape: BufferGeometry, tint: number) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute('uv');
    const count = geometry.getAttribute('position').count;
    const rgb = new Color(tint),
      values = new Float32Array(count * 3);
    for (let v = 0; v < count; v++) rgb.toArray(values, v * 3);
    geometry.setAttribute('color', new BufferAttribute(values, 3));
    this.shapes.push(geometry);
  }
  oval(at: Point, radius: Point, tint: number) {
    this.paint(new SphereGeometry(1, 20, 12).scale(...radius).translate(...at), tint);
  }
  bar(from: Point, to: Point, r: number, tint: number, end = r) {
    const a = new Vector3(...from),
      b = new Vector3(...to);
    const tube = new CylinderGeometry(end, r, a.distanceTo(b), 8);
    tube.applyQuaternion(new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()));
    tube.translate(...a.lerp(b, 0.5).toArray());
    this.paint(tube, tint);
  }
  ring(at: Point, r: number, width: number, tint: number) {
    this.paint(new TorusGeometry(r, width, 6, 48).rotateY(Math.PI / 2).translate(...at), tint);
  }
  mesh(resources: Disposables) {
    const shape = resources.add(mergeGeometries(this.shapes)!);
    for (const part of this.shapes) part.dispose();
    return new Mesh(
      shape,
      resources.add(
        new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.54, metalness: 0.18 }),
      ),
    );
  }
}

export function roadBike(accent: number, resources: Disposables) {
  const parts = new Parts();
  const bb = bracket.toArray() as Point,
    seat: Point = [0, 0.8, 0.225],
    crown: Point = [0, 0.84, -0.33],
    fork: Point = [0, 0.7, -0.37];
  parts.bar(bb, seat, 0.024, accent, 0.018);
  parts.bar(seat, crown, 0.018, accent);
  parts.bar(bb, fork, 0.03, accent, 0.024);
  parts.bar(crown, fork, 0.025, ink);
  parts.bar(seat, [0, 0.93, 0.264], 0.014, ink);
  parts.oval([0, 0.932, 0.23], [0.078, 0.021, 0.137], ink);
  parts.bar(crown, [0, 0.9, -0.44], 0.018, ink);
  parts.bar([-0.2, 0.9, -0.44], [0.2, 0.9, -0.44], 0.014, ink);
  for (const z of [-0.5, 0.5]) {
    parts.ring([0, 0.34, z], 0.325, 0.015, rubber);
    parts.ring([0, 0.34, z], 0.297, 0.018, ink);
    parts.ring([0, 0.34, z], 0.315, 0.0025, steel);
    parts.bar([-0.06, 0.34, z], [0.06, 0.34, z], 0.016, steel);
    for (let n = 0; n < 18; n++) {
      const a = (n * Math.PI) / 9;
      parts.bar(
        [n % 2 ? 0.028 : -0.028, 0.34, z],
        [0, 0.34 + 0.29 * Math.sin(a), z + 0.29 * Math.cos(a)],
        0.0016,
        0x515760,
      );
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 0.2;
    parts.bar([side * 0.025, 0.28, 0.09], [side * 0.055, 0.34, 0.5], 0.013, ink, 0.008);
    parts.bar([side * 0.016, 0.736, 0.204], [side * 0.055, 0.34, 0.5], 0.012, accent, 0.008);
    parts.bar(fork, [side * 0.045, 0.34, -0.5], 0.018, accent, 0.01);
    parts.bar([x, 0.9, -0.44], [x, 0.955, -0.535], 0.018, ink);
    parts.bar([x, 0.955, -0.535], [x, 0.79, -0.52], 0.015, ink);
    parts.bar([x, 0.79, -0.52], [x, 0.76, -0.39], 0.014, ink);
  }
  parts.ring([0.06, 0.28, 0.09], 0.099, 0.008, steel);
  parts.ring([0.056, 0.34, 0.5], 0.049, 0.01, ink);
  parts.bar([0.06, 0.38, 0.09], [0.06, 0.39, 0.5], 0.004, steel);
  parts.bar([0.06, 0.18, 0.09], [0.06, 0.29, 0.5], 0.004, steel);
  parts.oval([0, 0.86, 0.26], [0.023, 0.036, 0.017], 0xff352b);
  parts.bar([0, 0.49, 0.06], [0, 0.63, 0.11], 0.036, 0xf2f6ed);
  return parts.mesh(resources);
}

export function helmet(tint: number, resources: Disposables) {
  const parts = new Parts();
  parts.oval([0, 1.477, -0.345], [0.111, 0.112, 0.157], ink);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.031;
    parts.oval(
      [x, 1.498 - i * i * 0.006, -0.343],
      [0.018, 0.099 - i * i * 0.003, 0.17 - i * i * 0.005],
      tint,
    );
  }
  parts.oval([0, 1.452, -0.202], [0.081, 0.022, 0.017], ink);
  parts.oval([0, 1.454, -0.185], [0.025, 0.008, 0.006], 0xebf3ea);
  return parts.mesh(resources);
}

export function drivetrain(resources: Disposables) {
  const arms = new Parts();
  for (const side of [-1, 1]) {
    arms.bar([side * 0.075, 0, 0], [side * 0.075, side * 0.1725, 0], 0.015, ink);
    arms.bar([side * 0.075, side * 0.1725, 0], [side * 0.155, side * 0.1725, 0], 0.009, steel);
  }
  const shoe = new Parts();
  shoe.oval([0, 0.042, 0.042], [0.049, 0.045, 0.135], 0xf4f5ed);
  shoe.oval([0, 0.01, 0.042], [0.05, 0.012, 0.136], ink);
  shoe.oval([0, 0.05, 0.157], [0.035, 0.025, 0.021], 0x20252b);
  const foot = shoe.mesh(resources);
  return { arms: arms.mesh(resources), feet: [foot, foot.clone()] };
}
