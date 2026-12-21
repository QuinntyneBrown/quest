import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  inject,
  input,
  output,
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

/** How many metres of the scenery the map shows from side to side. */
const SPAN_METRES = 130;
/** The most device pixels drawn for each CSS pixel. */
const MAX_PIXEL_RATIO = 2;

/**
 * The picture-in-picture map: a small map that moves under the rider, turned so the way they
 * are riding is up. The scenery's loop is a bright line, the part ridden this lap is drawn over
 * it in a second colour, and a marker in the middle is the rider. It is a button named "Open
 * the map"; the drawing is hidden from assistive technology.
 *
 * The scene supplies its frame distance. Without 3D, sample at 20 Hz and paint only
 * whole-pixel changes. Both paths share the cached layer and release it on destruction.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-ready]': 'ready()',
    '[attr.data-lap]': 'lap()',
    '[attr.data-ridden]': 'ridden()',
  },
  selector: 'qs-mini-map',
  styleUrl: './mini-map.scss',
  templateUrl: './mini-map.html',
})
export class MiniMap {
  /** The folder of the scenery's files, on Quest's own origin. */
  readonly assets = input.required<string>();
  /** Gives how far the rider has moved through the scenery, in metres, when a frame asks. */
  readonly distance = input.required<() => number>();
  /** The rider asked to open the map. */
  readonly open = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private data: MapData | null = null;
  private cache: MapLayerCache | null = null;
  private colours: MapPalette | null = null;
  private ticking: ReturnType<typeof setInterval> | undefined;
  private destroyed = false;
  /** Where the map was last drawn, to draw again only once the picture has moved. */
  private drawnAt = Number.NaN;
  /** The map's width in CSS pixels, kept up to date by an observer. */
  private size = 0;
  private observer: ResizeObserver | null = null;
  /** The display frame the map was last painted in, by the document's own animation clock. */
  private paintedIn: CSSNumberish | null = null;

  /** Whether the map has its scenery to draw. */
  protected readonly ready = signal(false);
  /** How many times the loop has been ridden round. */
  protected readonly lap = signal(0);
  /** How much of the loop has been ridden this lap, as a whole percentage. */
  protected readonly ridden = signal(0);

  constructor() {
    afterNextRender(() => void this.start());
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearInterval(this.ticking);
      this.observer?.disconnect();
      this.observer = null;
      this.cache?.release();
      this.cache = null;
    });
  }

  private async start(): Promise<void> {
    let data: MapData;
    try {
      data = await loadMap(this.assets());
    } catch {
      // A scenery with no map to read shows none; the ride goes on.
      return;
    }
    if (this.destroyed) return;
    const canvas = this.canvas().nativeElement;
    this.colours = mapPalette(canvas);
    this.data = data;
    this.cache = new MapLayerCache(data, this.colours, (width, height) =>
      Object.assign(document.createElement('canvas'), { width, height }),
    );
    this.size = canvas.clientWidth;
    this.observer = new ResizeObserver(([entry]) => {
      this.size = Math.round(entry.contentRect.width);
    });
    this.observer.observe(canvas);
    this.ready.set(true);
    this.draw();
    this.followClock();
  }

  /** Keep the inset moving while the scene loads or if 3D becomes unavailable. */
  followClock(): void {
    if (this.ready() && !this.destroyed && this.ticking === undefined) {
      this.ticking = setInterval(() => this.draw(), MAP_TICK_MS);
    }
  }

  followFrame(distance: number): void {
    if (this.ticking !== undefined) {
      clearInterval(this.ticking);
      this.ticking = undefined;
    }
    this.draw(distance);
  }

  private draw(frameDistance?: number): void {
    const { data, cache, colours } = this;
    if (!data || !cache || !colours) return;
    const canvas = this.canvas().nativeElement;
    // The map's size is kept by an observer: asking the page each frame would make it lay out.
    const size = this.size;
    if (!size) return;
    const distance = frameDistance ?? this.distance()();
    const metresToAPixel = SPAN_METRES / size;
    // Only the fallback clock skips subpixel motion.
    const backing = Math.round(size * Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    const stationary =
      frameDistance === undefined
        ? Math.abs(distance - this.drawnAt) < metresToAPixel
        : distance === this.drawnAt;
    // An interpolated frame may have advanced the percentage without being painted.
    // Keep the final reading accurate even if the canvas needs no new pixels.
    const progress = rideProgress(distance, data.path.length);
    this.lap.set(progress.lap);
    this.ridden.set(Math.round(progress.share * 100));
    if (stationary && canvas.width === backing) return;

    // Paint at most once for each frame the display shows. Where callbacks run faster than
    // the display, as when time is made up after a sleeping tab, a picture nobody would see
    // is not painted; the next frame paints where the rider is by then.
    const shown = document.timeline.currentTime;
    if (shown !== null && shown === this.paintedIn) return;
    this.paintedIn = shown;
    this.drawnAt = distance;

    if (canvas.width !== backing) canvas.width = canvas.height = backing;
    const context = canvas.getContext('2d');
    const layer = cache.layer();
    if (!context || !layer) return;
    const pose = data.path.pose(distance);
    const scale = backing / SPAN_METRES;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = colours.land;
    context.fillRect(0, 0, backing, backing);
    // The rider is in the middle and the way they ride is up: the map turns under them.
    context.translate(backing / 2, backing * 0.58);
    context.rotate(pose.heading + Math.PI);
    context.scale(scale, scale);
    context.translate(-pose.x, -pose.z);
    fillOpenWater(context, data, colours);
    const { minX, minZ, maxX, maxZ } = data.bounds;
    context.drawImage(layer.canvas as HTMLCanvasElement, minX, minZ, maxX - minX, maxZ - minZ);

    strokeLoop(context, data, progress.share, pose, colours, 5 * metresToAPixel);

    // The marker: an arrowhead, drawn the same size whatever the map's scale.
    context.setTransform(1, 0, 0, 1, backing / 2, backing * 0.58);
    drawMarker(context, backing * 0.085, colours);
  }
}
