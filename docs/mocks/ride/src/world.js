import * as T from 'three';
import { createCanopy } from './canopy.js';
import { createRider } from './rider.js';
import { at, grade, length } from './route.js';
import { planting, furniture } from './park.js';
import { lake, sunDir } from './lake.js';
import { terrain, verges } from './terrain.js';

export async function createWorld(canvas) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const camera = new T.PerspectiveCamera(46, 1, 0.08, 3200);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  let ratio = 1;
  function resize(scale = ratio) {
    ratio = scale;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    camera.aspect = w / h;
    camera.fov = Math.max(44, Math.min(65, 53 - camera.aspect * 4));
    renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(2600000 / (w * h))) * ratio);
    renderer.setSize(w, h, false);
    camera.updateProjectionMatrix();
  }
  resize();
  const hemi = new T.HemisphereLight(0xd9e8ff, 0xb89c79, 1.72);
  const sun = new T.DirectionalLight(0xffedcf, 3.33);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    near: 1,
    far: 108,
    left: -26,
    right: 26,
    bottom: -26,
    top: 26,
  });
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00023;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(hemi, sun, sun.target);
  scene.fog = new T.FogExp2(0xc9deeb, 0.0068);
  const loader = new T.TextureLoader();
  let seed = 4;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const load = async (id) => {
    const tex = await loader.loadAsync('./scenery/' + id + '.jpg');
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = id === 'asphalt_02' ? 8 : 4;
    return tex;
  };
  T.DefaultLoadingManager.setURLModifier(
    (path) => window.RIDE_ASSETS?.[path.replace(/^\.\//, '')] || path,
  );
  const placements = planting(random);
  const [sky, road, grass, sand, stone, trees] = await Promise.all([
    ...[
      'sunflowers_puresky',
      'asphalt_02',
      'leafy_grass',
      'coast_sand_03',
      'coast_land_rocks_01',
    ].map(load),
    createCanopy(scene, placements),
  ]);
  const { shade, shadeMap } = terrain(scene, { road, grass, sand }, random, placements);
  const props = await furniture(scene, stone, random, shade);
  const water = lake(scene, sky, random);
  const blades = verges(scene, random);
  const rider = createRider({ color: '#ff501c' });
  const partner = createRider({ color: '#167cc7', skin: '#9e6140' });
  scene.add(rider.group, partner.group);
  // Quantize the light target in its own basis to keep the projected shadows steady.
  const axisX = new T.Vector3().crossVectors(camera.up, sunDir).normalize();
  const axisY = new T.Vector3().crossVectors(sunDir, axisX);
  const look = new T.Vector3();
  function draw({ distance: s, time, crank, view = 0, steer = 0, pace = 0 }) {
    const a = at(s);
    const curve = at(s + 3).yaw - a.yaw;
    const lean = Math.sin(curve) * -0.61;
    rider.group.position.copy(a.offset(steer, 0.006));
    rider.group.rotation.set(Math.atan(grade(s) / 100), a.yaw, lean, 'YXZ');
    rider.group.visible = view !== 1;
    rider.update(crank, s / 0.34, time);
    // A second rider keeps a constant speed in the trial and cruises in free rides.
    const other = pace ? time * pace : 19 + time * 6.7;
    const separation = (other - s) % length;
    const visible = Math.abs(separation) < 110 || Math.abs(separation) > length - 110;
    partner.group.visible = visible;
    if (visible) {
      const b = at(other);
      partner.group.position.copy(
        b.offset(pace ? -1.49 : -1.49 + 0.85 * (1 - T.MathUtils.smoothstep(time, 0, 6)), 0.006),
      );
      partner.group.rotation.set(
        Math.atan(grade(other) / 100),
        b.yaw,
        -0.55 * Math.sin(at(other + 3).yaw - b.yaw),
        'YXZ',
      );
      partner.update(time * (pace ? 9.3 : 7.7) + 3.1, other / 0.34, time);
    }
    const pitch = grade(s) * 0.01;
    if (view === 1) {
      camera.position.copy(a.offset(steer, 1.62));
      look.copy(at(s + 13).offset(steer, 0.68));
    } else {
      const far = view === 2;
      const distance = far ? 8.4 : 5.72;
      const h = far ? 2.83 : 2.04;
      const side = far ? 0.83 : -0.81;
      camera.position
        .copy(a.offset(steer + side, h - pitch * distance))
        .addScaledVector(a.d, -distance);
      look.copy(a.offset(steer, far ? 1.83 : 1.45));
      if (camera.aspect < 0.9) look.y -= 0.22;
    }
    camera.lookAt(look);
    const center = a.p.clone().addScaledVector(a.d, 10);
    for (const axis of [axisX, axisY]) {
      const texel = 52 / sun.shadow.mapSize.x;
      const p = center.dot(axis);
      center.addScaledVector(axis, Math.round(p / texel) * texel - p);
    }
    sun.target.position.copy(center);
    sun.position.copy(center).addScaledVector(sunDir, 56);
    trees.update(camera.position, time);
    props(camera.position);
    blades(camera.position);
    water(camera, time);
    renderer.render(scene, camera);
  }
  function dispose() {
    trees.dispose();
    rider.dispose();
    partner.dispose();
    const resources = new Set([sky, stone, sand, road, grass, shadeMap]);
    scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.isMesh) {
        resources.add(o.geometry);
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
      }
    });
    for (const res of resources) res.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    T.DefaultLoadingManager.setURLModifier(undefined);
  }
  return { draw, resize, dispose };
}
