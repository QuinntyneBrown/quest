import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { landscape } from './scenery-light';
import {
  type BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  HemisphereLight,
  type Mesh,
  MeshBasicNodeMaterial,
  Scene,
} from 'three/webgpu';
import type { Disposables } from './disposables';
import { type PathPoint, ScenePath } from './scene-path';

/** What a scenery's `path.json` holds: its looping path and its sky. */
interface SceneryFile {
  readonly points: readonly (readonly [number, number, number])[];
  readonly sky: {
    /** The sky's colour at the horizon, as sRGB from 0 to 1. */
    readonly color: readonly [number, number, number];
    /** Where the haze starts and where it has hidden everything, in metres. */
    readonly hazeFrom: number;
    readonly hazeTo: number;
    /** How far the camera sees, in metres. */
    readonly far: number;
    /** How bright the light on the rider is, from 0 to 1; full daylight when absent. */
    readonly light?: number;
    /** The colour the water's ripples catch, as sRGB from 0 to 1; a pale sky blue when absent. */
    readonly ripple?: readonly [number, number, number];
  };
}

/** A scenery ready to ride through. */
export interface LoadedScenery {
  readonly scene: Scene;
  readonly path: ScenePath;
  /** How far the camera must see to take the scenery in. */
  readonly far: number;
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Whether a file read from the scenery's folder is the path and sky the scene needs. */
function isSceneryFile(value: unknown): value is SceneryFile {
  const file = value as Partial<SceneryFile> | null;
  const sky = file?.sky;
  return (
    Array.isArray(file?.points) &&
    file.points.length >= 3 &&
    file.points.every(
      (point) => Array.isArray(point) && point.length === 3 && point.every(isNumber),
    ) &&
    Array.isArray(sky?.color) &&
    sky.color.length === 3 &&
    sky.color.every(isNumber) &&
    isNumber(sky.hazeFrom) &&
    isNumber(sky.hazeTo) &&
    isNumber(sky.far) &&
    (sky.light === undefined || isNumber(sky.light)) &&
    (sky.ripple === undefined ||
      (Array.isArray(sky.ripple) && sky.ripple.length === 3 && sky.ripple.every(isNumber)))
  );
}

/**
 * Loads a built scenery from its folder on Quest's own origin: `path.json`, its looping path
 * and sky, and `<id>.glb`, its geometry with its colours and its light baked into the
 * vertices. The scenery is drawn unlit, in a few draw calls, which is what a low-power tablet
 * can keep smooth. Every geometry and material is added to `disposables`. It rejects if a file
 * cannot be read or is not what it should be.
 */
export async function loadScenery(
  assets: string,
  id: string,
  disposables: Disposables,
): Promise<LoadedScenery> {
  const folder = new URL(assets + '/', document.baseURI);
  const response = await fetch(new URL('path.json', folder));
  const file: unknown = response.ok ? await response.json() : null;
  if (!isSceneryFile(file)) throw new Error('The scenery has no path');
  const gltf = await new GLTFLoader().loadAsync(new URL(id + '.glb', folder).href);

  const sky = new Color().setRGB(file.sky.color[0], file.sky.color[1], file.sky.color[2], 'srgb');
  const scene = new Scene();
  scene.background = sky;
  scene.fog = new Fog(sky, file.sky.hazeFrom, file.sky.hazeTo);

  const [r, g, b] = file.sky.ripple ?? [0.61, 0.79, 0.9];
  const { road, land, foliage, water } = landscape(
    scene,
    id,
    sky,
    new Color().setRGB(r, g, b, 'srgb'),
    disposables,
  );
  foliage.side = DoubleSide;
  const solid = disposables.add(new MeshBasicNodeMaterial({ vertexColors: true }));
  const surfaces = new Map([
    ['Road', road],
    ['Land', land],
    ['Trees', foliage],
    ['Water', water],
  ]);
  gltf.scene.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    disposables.add(mesh.geometry as BufferGeometry);
    // The file names no materials; the loader gave each mesh a default to be replaced.
    const given = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    given.forEach((material) => material.dispose());
    mesh.material = surfaces.get(mesh.name) ?? solid;
    // The scenery stands still: its places are worked out once.
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
  });
  scene.add(gltf.scene);
  // The scenery carries its own light; these light the rider, who is not baked.
  // A scenery at dusk or at night says how much dimmer than daylight.
  const bright = Math.min(1, Math.max(0, file.sky.light ?? 1));
  scene.add(new HemisphereLight(0xe6f2ff, 0x5a7340, 1.6 * bright));
  const sun = new DirectionalLight(0xfff4dc, 1.7 * bright);
  sun.position.set(-45, 82, 35);
  scene.add(sun);

  const points: PathPoint[] = file.points.map(([x, y, z]) => ({ x, y, z }));
  return { scene, path: new ScenePath(points), far: file.sky.far };
}
