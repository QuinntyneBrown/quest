import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { type MapData, loadMap } from './map-data';
import { MapLayerCache } from './map-layer-cache';
import {
  MAP_TICK_MS,
  type MapPalette,
  drawMarker,
  fillOpenWater,
  mapPalette,
  strokeLoop,
} from './map-paint';
import { rideProgress } from './ride-progress';

/** The room left round the loop, as a share of its size. */
const MARGIN = 0.14;
const MAX_PIXEL_RATIO = 2;

/**
 * The whole of the scenery's loop, north up: the loop, the part ridden this lap over it and the
 * rider's marker pointing the way they ride. It follows the rider as the small map does, from
 * the same source, and paints only when the rider has moved a pixel. Its drawing is hidden from
 * assistive technology; whatever shows it says in words what it is. Its cached layer and its
 * timer go when it is destroyed.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-ready]': 'ready()', '[attr.data-ridden]': 'ridden()' },
  selector: 'qs-full-map',
  styleUrl: './full-map.scss',
  templateUrl: './full-map.html',
})
export class FullMap {
  /** The folder of the scenery's files, on Quest's own origin. */
  readonly assets = input.required<string>();
  /** Gives how far the rider has moved through the scenery, in metres, when asked. */
  readonly distance = input.required<() => number>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private data: MapData | null = null;
  private cache: MapLayerCache | null = null;
  private palette: MapPalette | null = null;
  private ticking: ReturnType<typeof setInterval> | undefined;
  private observer: ResizeObserver | null = null;
  private box = { width: 0, height: 0 };
  private destroyed = false;
  private drawnAt = Number.NaN;
  private drawnWidth = 0;

  /** Whether the map has its scenery to draw. */
  protected readonly ready = signal(false);
  /** How much of the loop has been ridden this lap, as a whole percentage. */
  protected readonly ridden = signal(0);

  constructor() {
    afterNextRender(() => void this.start());
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearInterval(this.ticking);
      this.observer?.disconnect();
      this.cache?.release();
      this.cache = null;
    });
  }

  private async start(): Promise<void> {
    let data: MapData;
    try {
      data = await loadMap(this.assets());
    } catch {
      return;
    }
    if (this.destroyed) return;
    const canvas = this.canvas().nativeElement;
    this.palette = mapPalette(canvas);
    this.data = data;
    this.cache = new MapLayerCache(data, this.palette, (width, height) =>
      Object.assign(document.createElement('canvas'), { width, height }),
    );
    this.box = { width: canvas.clientWidth, height: canvas.clientHeight };
    this.observer = new ResizeObserver(([entry]) => {
      this.box = {
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      };
    });
    this.observer.observe(canvas);
    this.ready.set(true);
    this.draw();
    this.ticking = setInterval(() => this.draw(), MAP_TICK_MS);
  }

  private draw(): void {
    const { data, cache, palette } = this;
    const { width, height } = this.box;
    if (!data || !cache || !palette || !width || !height) return;
    // The loop's own box, with room round it, fitted to the canvas.
    const xs = data.loop.map(([x]) => x);
    const zs = data.loop.map(([, z]) => z);
    const [minX, maxX, minZ, maxZ] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...zs),
      Math.max(...zs),
    ];
    const wide = (maxX - minX) * (1 + 2 * MARGIN);
    const tall = (maxZ - minZ) * (1 + 2 * MARGIN);
    const metresToAPixel = Math.max(wide / width, tall / height);

    const distance = this.distance()();
    if (Math.abs(distance - this.drawnAt) < metresToAPixel && this.drawnWidth === width) return;
    const progress = rideProgress(distance, data.path.length);
    this.ridden.set(Math.round(progress.share * 100));
    this.drawnAt = distance;
    this.drawnWidth = width;

    const canvas = this.canvas().nativeElement;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const [pixelsWide, pixelsTall] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== pixelsWide || canvas.height !== pixelsTall) {
      canvas.width = pixelsWide;
      canvas.height = pixelsTall;
    }
    const context = canvas.getContext('2d');
    const layer = cache.layer();
    if (!context || !layer) return;
    const scale = ratio / metresToAPixel;
    const pose = data.path.pose(distance);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = palette.land;
    context.fillRect(0, 0, pixelsWide, pixelsTall);
    // North is up: east to the right, south down, the loop in the middle.
    context.translate(pixelsWide / 2, pixelsTall / 2);
    context.scale(scale, scale);
    context.translate(-(minX + maxX) / 2, -(minZ + maxZ) / 2);
    fillOpenWater(context, data, palette);
    const bounds = data.bounds;
    context.drawImage(
      layer.canvas as HTMLCanvasElement,
      bounds.minX,
      bounds.minZ,
      bounds.maxX - bounds.minX,
      bounds.maxZ - bounds.minZ,
    );
    strokeLoop(context, data, progress.share, pose, palette, 5 * metresToAPixel);
    // The marker stays one size and points the way the rider is going.
    context.translate(pose.x, pose.z);
    context.rotate(Math.PI - pose.heading);
    context.scale(1 / scale, 1 / scale);
    drawMarker(context, 9 * ratio, palette);
  }
}
