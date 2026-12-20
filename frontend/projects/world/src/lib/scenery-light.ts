import {
  BackSide,
  CanvasTexture,
  Mesh,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SphereGeometry,
  type Color,
  type Scene,
} from 'three/webgpu';
import {
  cameraPosition,
  color,
  mix,
  positionLocal,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import type { Disposables } from './disposables';

// Mipmaps filter the grain as the ground recedes. Wrap each octave across both seams.
function detailTile() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  let seed = 571;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
  const tile = ctx.createImageData(512, 512);
  const field = new Float32Array(512 * 512);
  for (let size = 8; size <= 256; size *= 2) {
    const grid = Float32Array.from({ length: size * size }, random);
    const at = (x: number, y: number) => grid[(x % size) + (y % size) * size];
    const smooth = (t: number) => t * t * (3 - 2 * t);
    for (let i = 0; i < field.length; i++) {
      const x = ((i % 512) * size) / 512,
        y = ((i >> 9) * size) / 512;
      const a = Math.floor(x),
        b = Math.floor(y);
      const u = smooth(x - a),
        v = smooth(y - b);
      const row = (j: number) => at(a, j) * (1 - u) + at(a + 1, j) * u;
      field[i] += ((1 - v) * row(b) + v * row(b + 1) - 0.5) * Math.pow(8 / size, 0.64);
    }
  }
  for (let i = 0; i < field.length; i++) {
    tile.data.set([128 + field[i] * 190, random() * 255, random() * 255, 255], 4 * i);
  }
  ctx.putImageData(tile, 0, 0);
  const tileMap = new CanvasTexture(canvas);
  tileMap.wrapS = tileMap.wrapT = RepeatWrapping;
  return tileMap;
}

export function landscape(
  scene: Scene,
  id: string,
  horizon: Color,
  reflection: Color,
  resources: Disposables,
) {
  const tile = resources.add(detailTile());
  const night = id === 'city',
    sunset = id === 'coast' || id === 'canyon';
  const material = () => resources.add(new MeshBasicNodeMaterial());
  const sky = material();
  sky.side = BackSide;
  sky.fog = false;
  sky.depthWrite = false;
  const direction = positionLocal.normalize();
  const height = direction.y.max(0);
  const uv = direction.xz.div(height.add(0.09)).mul(0.135);
  const vapour = texture(tile, uv).r.add(texture(tile, uv.mul(3.7)).r.mul(0.32));
  const veil = smoothstep(0.56, 0.93, vapour).mul(smoothstep(0, 0.09, height));
  const blue = mix(
    color(horizon),
    color(night ? 0x03051b : sunset ? 0x655384 : 0x226bbc),
    height.mul(2.25).clamp(),
  );
  const cloud = mix(blue, color(night ? 0x242846 : sunset ? 0xffc598 : 0xfffafa), veil.mul(0.94));
  const lens = direction.dot(vec3(-0.42, sunset ? 0.12 : 0.32, 0.88).normalize()).max(0);
  sky.colorNode = cloud.add(
    color(night ? 0x6277af : 0xffefd5).mul(
      lens
        .pow(15)
        .mul(0.47)
        .add(lens.pow(170).mul(0.71))
        .add(smoothstep(0.9993, 0.9996, lens)),
    ),
  );
  const dome = new Mesh(resources.add(new SphereGeometry(8, 40, 20)), sky);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  dome.onBeforeRender = (_renderer, _scene, camera) => {
    dome.position.copy(camera.position);
    dome.updateMatrixWorld();
  };
  scene.add(dome);

  const road = material(),
    land = material(),
    water = material(),
    foliage = material();
  const plane = positionWorld.xz;
  const stone = texture(tile, plane.mul(0.21));
  const grain = stone.g.sub(0.5).mul(0.96).add(stone.r.mul(0.33)).add(0.85);
  const stain = texture(tile, plane.mul(0.033)).r;
  const canopy = stain.add(stone.r.mul(0.45)).add(texture(tile, plane.mul(0.83)).r.mul(0.22));
  const wooded = id === 'lakeside' || id === 'forest';
  const shade = wooded
    ? mix(vec3(0.31, 0.38, 0.5), vec3(1.1, 1.05, 0.92), smoothstep(0.73, 0.87, canopy))
    : vec3(1);
  const tint = id === 'lakeside' ? vec3(0.35, 0.38, 0.42) : vec3(1);
  road.colorNode = vertexColor().rgb.mul(tint).mul(grain).mul(shade).mul(stain.mul(0.44).add(0.79));
  land.colorNode = vertexColor()
    .rgb.mul(shade)
    .mul(stone.r.mul(0.76).add(0.57))
    .mul(stain.mul(0.77).add(0.54));
  const leaves = texture(tile, positionWorld.xz.add(positionWorld.y.mul(0.82)).mul(0.55));
  const spray = texture(
    tile,
    positionWorld.xy.sub(positionWorld.z.mul(0.32)).mul(vec2(1.8, 0.75)),
  ).r;
  if (wooded) {
    foliage.alphaTest = 0.37;
    foliage.opacityNode = mix(
      1,
      spray.mul(0.72).add(leaves.r.mul(0.28)),
      smoothstep(0.01, 0.055, vertexColor().g.sub(vertexColor().r)),
    );
  }
  foliage.colorNode = vertexColor()
    .rgb.mul(leaves.r.mul(0.7).add(spray.mul(0.85)).add(0.03))
    .mul(leaves.g.mul(0.5).add(0.75));
  const clock = uniform(0);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  clock.onFrameUpdate(({ deltaTime }) => {
    if (!motion.matches) clock.value += deltaTime;
    return clock.value;
  });
  const wave = texture(tile, plane.mul(vec2(0.023, 0.25)).add(clock.mul(0.016)))
    .r.add(texture(tile, plane.mul(vec2(0.13, 0.041)).sub(clock.mul(0.021))).r)
    .mul(0.5);
  const view = positionWorld.sub(cameraPosition).normalize();
  const sheen = view
    .dot(vec3(-0.42, -0.12, 0.88).normalize())
    .max(0)
    .pow(25);
  water.colorNode = mix(
    vertexColor().rgb.mul(wave.add(0.46)),
    color(reflection),
    smoothstep(0.39, 0.88, wave).mul(0.58),
  ).add(
    color(night ? 0xf09540 : 0xffecd0)
      .mul(sheen)
      .mul(smoothstep(0.59, 0.8, wave)),
  );
  return { road, land, foliage, water };
}
