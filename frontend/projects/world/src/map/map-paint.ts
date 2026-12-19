import type { MapData } from './map-data';
import type { MapColours } from './map-layer-cache';

/** Every colour a map is painted in. */
export interface MapPalette extends MapColours {
  readonly loop: string;
  readonly ridden: string;
  readonly edge: string;
}

/** Reads the map's colours from the design's tokens, by role, as an element sees them. */
export function mapPalette(element: Element): MapPalette {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    land: token('--ride-map-land'),
    water: token('--ride-map-water'),
    street: token('--ride-map-street'),
    loop: token('--ride-map-loop'),
    ridden: token('--ride-map-ridden'),
    edge: token('--ride-map-edge'),
  };
}

/**
 * Strokes the loop, then the part ridden this lap over it in its second colour, from the
 * loop's start to where the rider is. The context is already in the scenery's metres.
 */
export function strokeLoop(
  context: CanvasRenderingContext2D,
  data: MapData,
  share: number,
  rider: { readonly x: number; readonly z: number },
  palette: MapPalette,
  width: number,
): void {
  context.lineJoin = context.lineCap = 'round';
  context.lineWidth = width;
  context.strokeStyle = palette.loop;
  context.beginPath();
  for (const [x, z] of data.loop) context.lineTo(x, z);
  context.closePath();
  context.stroke();
  const reached = Math.floor(share * data.loop.length);
  context.strokeStyle = palette.ridden;
  context.beginPath();
  for (let index = 0; index <= reached && index < data.loop.length; index++)
    context.lineTo(data.loop[index][0], data.loop[index][1]);
  context.lineTo(rider.x, rider.z);
  context.stroke();
}

/** Draws the rider's marker, an arrowhead pointing up, about the context's origin. */
export function drawMarker(
  context: CanvasRenderingContext2D,
  size: number,
  palette: MapPalette,
): void {
  context.beginPath();
  context.moveTo(0, -size * 1.25);
  context.lineTo(size, size);
  context.lineTo(0, size * 0.55);
  context.lineTo(-size, size);
  context.closePath();
  context.fillStyle = palette.ridden;
  context.fill();
  context.lineWidth = Math.max(1, size * 0.14);
  context.strokeStyle = palette.edge;
  context.stroke();
}

/** How often a map looks at where the rider is, in milliseconds: under a pixel at a sprint. */
export const MAP_TICK_MS = 50;

/** Far enough to cover any view of the map, in metres. */
const FAR = 100_000;

/**
 * Fills the water that lies beyond the cached layer: the layer stops at the land's western
 * edge, and the water goes on to the west, and north and south along its shore. The context is
 * already in the scenery's metres. It does nothing for a scenery with no water.
 */
export function fillOpenWater(
  context: CanvasRenderingContext2D,
  data: MapData,
  palette: MapPalette,
): void {
  const { shore, bounds } = data;
  if (shore.length < 2) return;
  context.fillStyle = palette.water;
  context.fillRect(-FAR, -FAR, bounds.minX + FAR, 2 * FAR);
  context.fillRect(bounds.minX, -FAR, shore[0][0] - bounds.minX, bounds.minZ + FAR);
  const last = shore[shore.length - 1];
  context.fillRect(bounds.minX, bounds.maxZ, last[0] - bounds.minX, FAR);
}
