import { type PathPoint, ScenePath } from '../lib/scene-path';

/** A point on the map, in metres: `x` east and `z` south, as the scenery's own coordinates. */
export type MapPoint = readonly [x: number, z: number];

/** What a scenery's map is drawn from. */
export interface MapData {
  /** The looping path, the same one the 3D scene rides. */
  readonly path: ScenePath;
  /** The loop as points close together, to stroke. */
  readonly loop: readonly MapPoint[];
  /** The water's edge from north to south; empty where the scenery has no water to the west. */
  readonly shore: readonly MapPoint[];
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
}

/** How far apart the loop's points are for stroking, in metres. */
const STROKE_EVERY = 4;
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isPoints = (value: unknown, size: number): value is number[][] =>
  Array.isArray(value) &&
  value.every((point) => Array.isArray(point) && point.length === size && point.every(isNumber));

/**
 * Builds a scenery's map from its two files: `path.json`, whose points are the loop the 3D
 * scene rides, and `map.json`, the water's edge and the land's bounds. Both ship with the
 * scenery; no map tile is fetched (L2-033 AC3). It throws if either is not what it should be.
 */
export function mapData(pathFile: unknown, mapFile: unknown): MapData {
  const points = (pathFile as { points?: unknown } | null)?.points;
  const map = mapFile as { shore?: unknown; bounds?: Record<string, unknown> } | null;
  const bounds = map?.bounds;
  if (
    !isPoints(points, 3) ||
    points.length < 3 ||
    !isPoints(map?.shore ?? [], 2) ||
    !bounds ||
    !['minX', 'maxX', 'minZ', 'maxZ'].every((side) => isNumber(bounds[side])) ||
    !((bounds['maxX'] as number) > (bounds['minX'] as number)) ||
    !((bounds['maxZ'] as number) > (bounds['minZ'] as number))
  )
    throw new Error('The scenery has no map');
  const path = new ScenePath(points.map(([x, y, z]): PathPoint => ({ x, y, z })));
  const loop: MapPoint[] = [];
  for (let along = 0; along < path.length; along += STROKE_EVERY) {
    const pose = path.pose(along);
    loop.push([pose.x, pose.z]);
  }
  return {
    path,
    loop,
    shore: ((map?.shore as number[][] | undefined) ?? []).map(([x, z]): MapPoint => [x, z]),
    bounds: bounds as MapData['bounds'],
  };
}

/** Reads a scenery's map files from its folder on Quest's own origin. */
export async function loadMap(assets: string): Promise<MapData> {
  const folder = new URL(assets + '/', document.baseURI);
  const read = async (file: string): Promise<unknown> => {
    const response = await fetch(new URL(file, folder));
    return response.ok ? response.json() : null;
  };
  const [pathFile, mapFile] = await Promise.all([read('path.json'), read('map.json')]);
  return mapData(pathFile, mapFile);
}
