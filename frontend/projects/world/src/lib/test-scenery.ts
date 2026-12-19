import { color, fract, mix, positionWorld, sin, smoothstep, step, uv } from 'three/tsl';
import {
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
} from 'three/webgpu';
import type { Disposables } from './disposables';
import { type PathPoint, ScenePath } from './scene-path';

const SKY = 0x9fd0ee;
const ROAD_HALF_WIDTH = 3.5;
/** A tree every this many metres, on each side of the road. */
const TREE_EVERY = 16;

/** A loop of about 700 m: a circle pulled in and out three times, so the road keeps turning. */
function loop(): PathPoint[] {
  return Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * Math.PI * 2;
    const radius = 110 + 28 * Math.sin(angle * 3);
    return { x: Math.sin(angle) * radius, y: 0, z: Math.cos(angle) * radius };
  });
}

/**
 * The test scenery: flat ground, a road round a loop and trees beside it, lit by a sky light
 * and a sun with no shadows. It stands in until the real sceneries are built, and is made of
 * the same parts they will be: a looping `ScenePath` and node materials written in TSL. Every
 * geometry and material is added to `disposables`.
 */
export function buildTestScenery(disposables: Disposables): { scene: Scene; path: ScenePath } {
  const path = new ScenePath(loop());
  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, 70, 380);
  scene.add(new HemisphereLight(0xdff1ff, 0x4f6b3a, 1.5));
  const sun = new DirectionalLight(0xfff2d6, 1.8);
  sun.position.set(120, 200, 80);
  scene.add(sun);

  // Ground: two greens in soft patches, placed by where the ground is in the world.
  const ground = disposables.add(new MeshLambertNodeMaterial());
  const patch = sin(positionWorld.x.mul(0.045)).mul(sin(positionWorld.z.mul(0.06)));
  ground.colorNode = mix(color(0x5c8f45), color(0x79ad55), smoothstep(-0.5, 0.5, patch));
  const field = new Mesh(disposables.add(new PlaneGeometry(1200, 1200)), ground);
  field.rotation.x = -Math.PI / 2;
  scene.add(field);

  // Road: a ribbon along the path, with a dashed line down its middle drawn in the material.
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  const steps = Math.ceil(path.length / 2);
  for (let index = 0; index <= steps; index++) {
    const distance = (index / steps) * path.length;
    const pose = path.pose(distance);
    // Across the road: at right angles to the way it goes.
    const acrossX = Math.cos(pose.heading);
    const acrossZ = -Math.sin(pose.heading);
    positions.push(
      pose.x - acrossX * ROAD_HALF_WIDTH,
      0.03,
      pose.z - acrossZ * ROAD_HALF_WIDTH,
      pose.x + acrossX * ROAD_HALF_WIDTH,
      0.03,
      pose.z + acrossZ * ROAD_HALF_WIDTH,
    );
    coordinates.push(0, distance / 8, 1, distance / 8);
    if (index < steps) {
      const corner = index * 2;
      // Wound so that the road faces up, towards the camera.
      indices.push(corner, corner + 2, corner + 1, corner + 1, corner + 2, corner + 3);
    }
  }
  const ribbon = disposables.add(new BufferGeometry());
  ribbon.setAttribute('position', new Float32BufferAttribute(positions, 3));
  ribbon.setAttribute('uv', new Float32BufferAttribute(coordinates, 2));
  ribbon.setIndex(indices);
  ribbon.computeVertexNormals();
  const asphalt = disposables.add(new MeshLambertNodeMaterial());
  const across = uv().x;
  const middle = step(0.48, across).mul(step(across, 0.52));
  const dash = middle.mul(step(0.5, fract(uv().y)));
  asphalt.colorNode = mix(color(0x3b4347), color(0xf2f2ea), dash);
  scene.add(new Mesh(ribbon, asphalt));

  // Trees: one geometry and one material drawn many times, so they cost one draw call.
  const count = Math.floor(path.length / TREE_EVERY) * 2;
  const trees = new InstancedMesh(
    disposables.add(new ConeGeometry(2.2, 8, 7)),
    disposables.add(new MeshLambertNodeMaterial({ color: 0x2f6b3a })),
    count,
  );
  // An instanced mesh holds its own buffer of places.
  disposables.add(trees);
  const place = new Matrix4();
  const upright = new Quaternion();
  for (let index = 0; index < count; index++) {
    const pose = path.pose(Math.floor(index / 2) * TREE_EVERY);
    const side = index % 2 === 0 ? 1 : -1;
    // Further from the road and a little taller for some, so the row does not look planted.
    const out = 9 + ((index * 7) % 5) * 2.5;
    const scale = 0.8 + ((index * 3) % 4) * 0.18;
    place.compose(
      new Vector3(
        pose.x + Math.cos(pose.heading) * out * side,
        4 * scale,
        pose.z - Math.sin(pose.heading) * out * side,
      ),
      upright,
      new Vector3(scale, scale, scale),
    );
    trees.setMatrixAt(index, place);
  }
  trees.instanceMatrix.needsUpdate = true;
  scene.add(trees);

  return { scene, path };
}
