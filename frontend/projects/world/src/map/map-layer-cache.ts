import type { MapData } from './map-data';

/** As much of a 2D canvas as the layer is drawn with. */
export interface LayerCanvas {
  width: number;
  height: number;
  getContext(kind: '2d'): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
}

/** The colours the map is drawn in, read from the design's tokens. */
export interface MapColours {
  readonly land: string;
  readonly water: string;
  readonly street: string;
}

/** The layer is never larger than this on its longer side, in pixels. */
const MAX_SIDE = 1400;
/** At most this many pixels for each metre. */
const MAX_SCALE = 2;
/** A faint line every this many metres, so the map is seen to move under the rider. */
const GRID_EVERY = 40;

/**
 * The map's still layer: the land, the water and a faint grid, drawn once into a canvas of its
 * own and kept for the ride. Each frame the map only crops and turns this picture, so what a
 * frame costs does not depend on how much there is to draw (L2-033 AC4). `release()` gives the
 * picture's memory back when the ride screen is left.
 */
export class MapLayerCache {
  private canvas: LayerCanvas | null = null;
  /** How many pixels of the layer there are for each metre. */
  private pixels = 1;

  constructor(
    private readonly data: MapData,
    private readonly colours: MapColours,
    private readonly makeCanvas: (width: number, height: number) => LayerCanvas,
  ) {}

  /** The layer's picture and its scale, drawn the first time it is asked for and kept. */
  layer(): { readonly canvas: LayerCanvas; readonly scale: number } | null {
    this.canvas ??= this.draw();
    return this.canvas ? { canvas: this.canvas, scale: this.pixels } : null;
  }

  /** Lets go of the picture. */
  release(): void {
    if (this.canvas) {
      // A canvas of no size holds no pixels.
      this.canvas.width = 0;
      this.canvas.height = 0;
    }
    this.canvas = null;
  }

  private draw(): LayerCanvas | null {
    const { minX, maxX, minZ, maxZ } = this.data.bounds;
    const wide = maxX - minX;
    const tall = maxZ - minZ;
    this.pixels = Math.min(MAX_SCALE, MAX_SIDE / Math.max(wide, tall));
    const canvas = this.makeCanvas(Math.ceil(wide * this.pixels), Math.ceil(tall * this.pixels));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.scale(this.pixels, this.pixels);
    context.translate(-minX, -minZ);
    context.fillStyle = this.colours.land;
    context.fillRect(minX, minZ, wide, tall);
    context.strokeStyle = this.colours.street;
    context.lineWidth = 1 / this.pixels;
    context.beginPath();
    for (let x = Math.ceil(minX / GRID_EVERY) * GRID_EVERY; x <= maxX; x += GRID_EVERY) {
      context.moveTo(x, minZ);
      context.lineTo(x, maxZ);
    }
    for (let z = Math.ceil(minZ / GRID_EVERY) * GRID_EVERY; z <= maxZ; z += GRID_EVERY) {
      context.moveTo(minX, z);
      context.lineTo(maxX, z);
    }
    context.stroke();
    // The water lies west of its edge, and is drawn over the grid.
    const { shore } = this.data;
    if (shore.length > 1) {
      context.fillStyle = this.colours.water;
      context.beginPath();
      context.moveTo(minX, shore[0][1]);
      for (const [x, z] of shore) context.lineTo(x, z);
      context.lineTo(minX, shore[shore.length - 1][1]);
      context.closePath();
      context.fill();
    }
    return canvas;
  }
}
