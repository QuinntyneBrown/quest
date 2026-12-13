import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, length } from './route.js';
import { bank, shore } from './terrain.js';
const { PI, sin } = Math;
export function planting(rng) {
  const trees = [];
  function add(s, x, height, type) {
    const { x: px, y, z } = at(s).offset(x, -0.2);
    trees.push({ x: px, y, z, height, type, seed: trees.length });
  }
  for (let i = 0; i < length; i += 5 + rng() * 5) {
    const prairie = i > 2440 && i < 2750;
    const species = rng() > 0.5 ? 'maple' : 'oak';
    if (!prairie) {
      add(i, -11 - 8 * rng(), 12 + 9 * rng(), species);
      if (i > 22 && rng() < 0.73)
        add(i, -4.9 - 5 * rng(), 10 + 8 * rng(), i < 590 && rng() > 0.55 ? 'willow' : species);
    }
    add(i, -22 - rng() * 12, 12 + 11 * rng(), rng() > 0.5 ? 'maple' : 'oak');
    if (shore(i) < 0.01) {
      if (!prairie && rng() < 0.64) add(i, 4.6 + 6 * rng(), 10 + 9 * rng(), species);
      add(i, 12 + 12 * rng(), 12 + 9 * rng(), rng() > 0.5 ? 'oak' : 'maple');
      add(i, 23 + 10 * rng(), 12 + 10 * rng(), species);
    } else if (i > 55 && i < 1200 && rng() < 0.235)
      add(
        i,
        Math.max(3.55, Math.min(bank(i) - 0.58, 4.7 + rng() * 2)),
        10 + rng() * 6,
        rng() > 0.41 ? 'willow' : species,
      );
  }
  for (const args of [
    [2, 5.4, 17, 'maple'],
    [1, -4.5, 17, 'oak'],
    [14, -7.2, 16, 'willow'],
    [21, -8.1, 18, 'maple'],
    [40, 4.2, 14, 'willow'],
    [68, 4.5, 12, 'oak'],
  ])
    add(...args);
  return trees;
}

function placard(scene, a, title, caption) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 388;
  const c = canvas.getContext('2d');
  c.fillStyle = '#183d32';
  c.fillRect(0, 0, 1024, 388);
  c.fillStyle = '#bced8e';
  c.font = 'bold 40px Arial';
  c.fillText('M   M I S S I S S A U G A', 44, 74);
  c.fillStyle = '#fffce9';
  c.font = 'bold 111px Arial';
  c.fillText(title, 40, 216, 948);
  c.font = '62px Arial';
  c.fillText(caption, 44, 300);
  c.fillStyle = '#85bce4';
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(0, 332 + i * 17);
    for (let x = 0; x <= 1024; x += 4) c.lineTo(x, 332 + 8 * sin(x * 0.024) + i * 17);
    c.lineWidth = 6;
    c.strokeStyle = '#88c4e0';
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(2.28, 0.817), new T.MeshLambertMaterial({ map }));
  mesh.position.copy(a.pos);
  mesh.rotation.y = a.yaw;
  mesh.translateY(1.177);
  mesh.translateZ(0.145);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
export async function furniture(scene, stoneMap, rng, shade) {
  const { scene: kit } = await new GLTFLoader().loadAsync('./scenery/park.glb');
  const types = {};
  // Bake Blender material groups to vertex colours once per prototype.
  for (const obj of kit.children) {
    const parts = [];
    obj.traverse((child) => {
      if (!child.isMesh) return;
      const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      const p = geo.attributes.position,
        col = [],
        uv = [];
      for (let i = 0; i < p.count; i++) {
        col.push(...child.material.color.toArray());
        uv.push(p.getX(i) + p.getY(i) * 0.37, p.getZ(i) + p.getY(i) * 0.8);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      parts.push(geo);
      child.geometry.dispose();
      child.material.dispose();
    });
    types[obj.name] = { g: mergeGeometries(parts), tiles: new Map() };
    parts.forEach((p) => p.dispose());
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.76,
    side: T.DoubleSide,
  });
  const rocks = mat.clone();
  rocks.map = stoneMap;
  rocks.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      float stoneValue=dot(texture2D(map,vMapUv).rgb, vec3(.5,.8,.4));
      diffuseColor.rgb*= (.39+min(1.2,stoneValue*3.4));
    `,
    );
  };
  function place(name, pos, yaw, scale = [1, 1, 1], tilt = 0) {
    const tile = Math.floor(pos.z / 94) + '-' + Math.floor(pos.x / 94);
    const item = types[name];
    if (name.startsWith('Stone')) shade(pos, 1.51, 0.82);
    if (name === 'Bench' || name === 'Picnic') shade(pos, 1.94, 0.7);
    if (name === 'Marker' || name === 'Rail') shade(pos, 0.51, 0.64);
    if (name === 'Sign') shade(pos, 1.65, 0.55);
    if (!item.tiles.has(tile)) item.tiles.set(tile, []);
    const q = new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw, tilt * 0.5, 'YXZ'));
    item.tiles.get(tile).push(new T.Matrix4().compose(pos, q, new T.Vector3(...scale)));
    return { pos, yaw };
  }
  for (let s = -90; s <= 1240; s += 0.91 + rng() * 0.59) {
    if (s > 35 && sin(s * 0.031) < -0.4) continue;
    const a = at(s);
    for (let i = 0; i < 2; i++) {
      const k = 0.52 + rng() * 0.7,
        x = bank(s) + 0.55 + i * 1.64;
      place(
        'Stone' + Math.floor(rng() * 4),
        a.offset(x, -0.15 - i * 0.85),
        rng() * PI * 2,
        [k * 1.48, k * 1.37, k * 1.35],
        rng() - 0.5,
      );
    }
  }
  for (const [s, n] of [
    [-28, 6],
    [92, 12],
    [303, 9],
    [652, 7],
    [810, 13],
    [982, 14],
    [1114, 9],
    [1540, 18],
    [1810, 11],
    [2015, 23],
    [2482, 22],
    [2749, 14],
  ]) {
    for (let i = 0; i < n; i++) {
      const t = s + i * 3,
        a = at(t),
        p = a.offset(3.05),
        q = at(t + 3).offset(3.05),
        v = q.clone().sub(p);
      place('Rail', p, Math.atan2(-v.z, v.x), [v.length() / 3, 1, 1]);
    }
  }
  for (let s = 24; s < length; s += 79 + rng() * 48) {
    const a = at(s);
    place('Marker', a.offset(-2.86), a.yaw + 0.32);
    if (shore(s) > 0.9) place('Bench', a.offset(-3.65), a.yaw + PI / 2);
    place('Picnic', at(s + 10).offset(-6 - rng() * 3), a.yaw + 1.4 * rng());
  }
  for (const s of [145, 577, 1108, 2260]) {
    const a = at(s);
    place('Shelter', a.offset(-9), a.yaw);
    for (const t of [-1.6, 1.6]) place('Picnic', a.offset(-9 + t, 0.07), a.yaw + PI / 2);
  }
  for (const [s, title, caption] of [
    [12, 'Jack Darling', 'Memorial Park'],
    [595, 'Waterfront Trail', 'Lorne Park'],
    [1102, 'Richard’s', 'Memorial Park'],
    [1820, 'Lorne Park', 'Waterfront Trail'],
    [2489, 'Jack Darling', 'Tallgrass Prairie'],
  ]) {
    const a = at(s);
    placard(scene, place('Sign', a.offset(-3.85), a.yaw + 0.56), title, caption);
  }
  for (const [s, x, yaw] of [
    [78, 79, 0.6],
    [140, 217, 2.9],
    [412, 100, 1.2],
    [660, 178, 0.2],
    [808, 72, 2.2],
    [1105, 83, 2.8],
    [1164, 145, 0.3],
  ]) {
    const a = at(s);
    place('Sailboat', a.offset(x, -a.p.y), yaw);
  }
  const meshes = [];
  for (const [key, type] of Object.entries(types))
    for (const matrices of type.tiles.values()) {
      const mesh = new T.InstancedMesh(
        type.g,
        key.startsWith('Stone') ? rocks : mat,
        matrices.length,
      );
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      meshes.push([mesh, key === 'Sailboat' ? 365 : 165]);
    }
  return (camera) => {
    for (const [mesh, limit] of meshes)
      mesh.visible = mesh.boundingSphere.distanceToPoint(camera) < limit;
  };
}
