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
import { type MapColours, MapLayerCache } from './map-layer-cache';
import { rideProgress } from './ride-progress';

/** How many metres of the scenery the map shows from side to side. */
const SPAN_METRES = 130;
/**
 * How often the map looks at where the rider is, in milliseconds. At a sprint the rider moves
 * about half a metre in this time, which is less than a pixel of the map, so the map is never
 * a pixel behind the 3D scene, and it costs a third of what a look on every frame would.
 */
const TICK_MS = 50;
/** The most device pixels drawn for each CSS pixel. */
const MAX_PIXEL_RATIO = 2;

/**
 * The picture-in-picture map: a small map that moves under the rider, turned so the way they
 * are riding is up. The scenery's loop is a bright line, the part ridden this lap is drawn over
 * it in a second colour, and a marker in the middle is the rider. It is a button named "Open
 * the map"; the drawing is hidden from assistive technology.
 *
 * It asks where the rider is twenty times a second, of the same source as the 3D scene, so the
 * two agree to within a pixel of the map. The still part
 * of the map is drawn once and cached; a frame crops and turns it and strokes two lines, and
 * only when the picture would move by a pixel. The cache and the timer go when the map is
 * destroyed.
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
  private colours: (MapColours & { loop: string; ridden: string; edge: string }) | null = null;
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
    const style = getComputedStyle(canvas);
    const token = (name: string) => style.getPropertyValue(name).trim();
    this.colours = {
      land: token('--mini-map-land'),
      water: token('--mini-map-water'),
      street: token('--mini-map-street'),
      loop: token('--mini-map-loop'),
      ridden: token('--mini-map-ridden'),
      edge: token('--mini-map-edge'),
    };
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
    this.ticking = setInterval(() => this.draw(), TICK_MS);
  }

  private draw(): void {
    const { data, cache, colours } = this;
    if (!data || !cache || !colours) return;
    const canvas = this.canvas().nativeElement;
    // The map's size is kept by an observer: asking the page each frame would make it lay out.
    const size = this.size;
    if (!size) return;
    const distance = this.distance()();
    const metresToAPixel = SPAN_METRES / size;
    // Nothing on the map has moved by a pixel: the last picture still stands.
    const backing = Math.round(size * Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    if (Math.abs(distance - this.drawnAt) < metresToAPixel && canvas.width === backing) return;

    const progress = rideProgress(distance, data.path.length);
    this.lap.set(progress.lap);
    this.ridden.set(Math.round(progress.share * 100));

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
    const { minX, minZ, maxX, maxZ } = data.bounds;
    context.drawImage(layer.canvas as HTMLCanvasElement, minX, minZ, maxX - minX, maxZ - minZ);

    context.lineJoin = context.lineCap = 'round';
    context.lineWidth = 5 * metresToAPixel;
    context.strokeStyle = colours.loop;
    context.beginPath();
    for (const [x, z] of data.loop) context.lineTo(x, z);
    context.closePath();
    context.stroke();
    // The part ridden this lap, from the loop's start to the rider.
    const reached = Math.floor(progress.share * data.loop.length);
    context.strokeStyle = colours.ridden;
    context.beginPath();
    for (let index = 0; index <= reached && index < data.loop.length; index++)
      context.lineTo(data.loop[index][0], data.loop[index][1]);
    context.lineTo(pose.x, pose.z);
    context.stroke();

    // The marker: an arrowhead, drawn the same size whatever the map's scale.
    context.setTransform(1, 0, 0, 1, backing / 2, backing * 0.58);
    const arrow = backing * 0.085;
    context.beginPath();
    context.moveTo(0, -arrow * 1.25);
    context.lineTo(arrow, arrow);
    context.lineTo(0, arrow * 0.55);
    context.lineTo(-arrow, arrow);
    context.closePath();
    context.fillStyle = colours.ridden;
    context.fill();
    context.lineWidth = Math.max(1, backing * 0.012);
    context.strokeStyle = colours.edge;
    context.stroke();
  }
}
