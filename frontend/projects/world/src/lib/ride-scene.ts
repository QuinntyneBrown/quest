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
import { type Fog, PerspectiveCamera, type Scene } from 'three/webgpu';
import type { DrawBackend } from '../support/draw-backend';
import { roadCyclist } from './road-cyclist';
import { cameraSway } from './camera-sway';
import { Disposables } from './disposables';
import { QUALITY_TIERS, QualityGovernor } from './quality-governor';
import type { ScenePath } from './scene-path';
import { type FigureLook, RiderFigure } from './rider-figure';
import { SceneRenderer } from './scene-renderer';
import { loadScenery } from './scenery-loader';
import { buildTestScenery } from './test-scenery';

/** The camera rides this far behind the rider's place and this high, looking this far ahead. */
const CAMERA_BEHIND = 4.5;
const CAMERA_HEIGHT = 1.8;
const LOOK_AHEAD = 14;
const LOOK_HEIGHT = 0.35;
/** The count of frames drawn is published once in this many, not on every frame. */
const PUBLISH_EVERY = 30;

/**
 * The 3D scene behind the cockpit: a canvas the rider moves through along the scenery's looping
 * path. It is told how far the rider has gone and draws from there; it knows nothing of the
 * ride's rules. Everything it makes on the graphics card is held in one list and disposed when
 * it is destroyed, and its one animation loop is stopped then. If the device cannot start the
 * scene it says so with `failed` and draws nothing.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-ready]': 'ready()',
    '[attr.data-backend]': 'backend()',
    '[attr.data-frames]': 'frames()',
    '[attr.data-scenery]': 'showing()',
    '[attr.data-rider]': 'riding()',
    '[attr.data-figure]': 'figure()',
    '[attr.data-sway]': "still() ? 'off' : 'on'",
    '[attr.data-quality]': 'quality()',
  },
  selector: 'qs-ride-scene',
  styleUrl: './ride-scene.scss',
  templateUrl: './ride-scene.html',
})
export class RideScene {
  /** Gives how far the rider has moved through the scenery, in metres, when a frame asks. */
  readonly distance = input.required<() => number>();
  /** The backend the device was found to have, before this library was fetched. */
  readonly use = input.required<DrawBackend>();
  /**
   * The scenery to ride through: its ID and the folder of its 3D files. A scenery with no
   * files yet is ridden through the stand-in.
   */
  readonly scenery = input<{ readonly id: string; readonly assets?: string } | null>(null);
  /** The look the rider is drawn with: its ID and what it looks like; `null` draws no rider. */
  readonly look = input<(FigureLook & { readonly id: string }) | null>(null);
  /** Gives how far the cranks have turned, in radians, when a frame asks. */
  readonly crank = input<() => number>(() => 0);
  /** Distance used for this frame, shared with the moving inset. */
  readonly frameDistance = output<number>();
  /** The device could not start the scene. */
  readonly failed = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly disposables = new Disposables();
  private renderer: SceneRenderer | null = null;
  private observer: ResizeObserver | null = null;
  private destroyed = false;
  private drawn = 0;
  private readonly governor = new QualityGovernor();
  private lastFrameAt = 0;
  /** The scenery's own view distance and haze, which a lower tier draws a share of. */
  private reach = { far: 600, hazeFrom: 0, hazeTo: 0 };
  /** Whether the rider asked for less motion; followed while the scene lives. */
  private readonly lessMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly motionChanged = () => this.still.set(this.lessMotion?.matches ?? false);

  /** Whether the scene has drawn its first frame. */
  protected readonly ready = signal(false);
  /** Which backend draws it: `webgpu` or `webgl2`; `null` until it has started. */
  protected readonly backend = signal<DrawBackend | null>(null);
  /** What is being drawn: a scenery's ID, or `test` for the stand-in; `null` until it is. */
  protected readonly showing = signal<string | null>(null);
  /** The look the rider is drawn with, by its ID; `null` while no rider is drawn. */
  protected readonly figure = signal<'simple' | 'fitted' | null>(null);
  protected readonly riding = signal<string | null>(null);
  /** Whether the camera is held still, for a rider who asked for less motion. */
  protected readonly still = signal(this.lessMotion?.matches ?? false);
  /** The quality tier being drawn: 0 is the best, 3 the lowest. */
  protected readonly quality = signal(0);
  /** How many frames have been drawn, to the nearest 30. */
  protected readonly frames = signal(0);

  constructor() {
    this.lessMotion?.addEventListener('change', this.motionChanged);
    afterNextRender(() => void this.start());
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private async start(): Promise<void> {
    const canvas = this.canvas().nativeElement;
    let renderer: SceneRenderer;
    try {
      renderer = await SceneRenderer.create(canvas, this.use(), this.disposables);
    } catch {
      this.disposables.disposeAll();
      if (!this.destroyed) this.failed.emit();
      return;
    }
    // The rider may have left while the renderer was starting.
    if (this.destroyed) {
      this.disposables.disposeAll();
      return;
    }
    this.renderer = renderer;
    this.backend.set(renderer.backend);
    const chosen = this.scenery();
    let scenery: { scene: Scene; path: ScenePath; far: number };
    try {
      scenery = chosen?.assets
        ? await loadScenery(chosen.assets, chosen.id, this.disposables)
        : { ...buildTestScenery(this.disposables), far: 600 };
    } catch {
      // The scenery's files could not be read: the ride goes on over its picture.
      this.stop();
      this.failed.emit();
      return;
    }
    if (this.destroyed) {
      this.disposables.disposeAll();
      return;
    }
    this.showing.set(chosen?.assets ? chosen.id : 'test');
    const { scene, path } = scenery;
    const look = this.look();
    let rider: RiderFigure | Awaited<ReturnType<typeof roadCyclist>> | null = null;
    if (look) {
      try {
        rider = await roadCyclist(look, this.disposables);
        this.figure.set('fitted');
      } catch {
        rider = new RiderFigure(look, this.disposables);
        this.figure.set('simple');
      }
      if (this.destroyed) {
        this.disposables.disposeAll();
        return;
      }
    }
    if (rider) scene.add(rider.group);
    this.riding.set(look?.id ?? null);
    const camera = new PerspectiveCamera(58, 1, 0.5, scenery.far);
    const haze = scene.fog as Fog | null;
    this.reach = { far: scenery.far, hazeFrom: haze?.near ?? 0, hazeTo: haze?.far ?? 0 };
    renderer.pixelRatio(QUALITY_TIERS[0].pixelRatio);
    const fit = () => {
      const { clientWidth, clientHeight } = canvas;
      renderer.resize(clientWidth, clientHeight);
      camera.aspect = clientWidth / Math.max(1, clientHeight);
      camera.updateProjectionMatrix();
    };
    fit();
    this.observer = new ResizeObserver(fit);
    this.observer.observe(canvas);
    renderer.start((time) => this.frame(scene, camera, path, rider, time));
  }

  private frame(
    scene: Scene,
    camera: PerspectiveCamera,
    path: ScenePath,
    rider: RiderFigure | Awaited<ReturnType<typeof roadCyclist>> | null,
    time: number,
  ): void {
    const distance = this.distance()();
    if (rider) {
      const at = path.pose(distance);
      rider.group.position.set(at.x, at.y, at.z);
      const before = path.pose(distance - 0.5),
        after = path.pose(distance + 0.5);
      const heading = Math.atan2(after.x - before.x, after.z - before.z);
      const grade = Math.atan2(
        after.y - before.y,
        Math.hypot(after.x - before.x, after.z - before.z),
      );
      const bend = Math.sin(path.pose(distance + 3).heading - heading);
      const fitted = this.figure() === 'fitted';
      rider.group.rotation.set(
        fitted ? grade : -grade,
        heading + (fitted ? Math.PI : 0),
        this.still() ? 0 : Math.max(-0.14, Math.min(0.14, bend)) * (fitted ? 1 : -1),
        'YXZ',
      );
      rider.turn(this.crank()(), this.still());
    }
    const eye = path.pose(distance - CAMERA_BEHIND);
    const ahead = path.pose(distance + LOOK_AHEAD);
    // The camera sways a little with the pedalling, across the path and up; not for a rider
    // who asked for less motion.
    const sway = cameraSway(this.crank()(), this.still());
    camera.position.set(
      eye.x + Math.cos(eye.heading) * sway.across,
      eye.y + CAMERA_HEIGHT + sway.up,
      eye.z - Math.sin(eye.heading) * sway.across,
    );
    camera.lookAt(ahead.x, ahead.y + LOOK_HEIGHT, ahead.z);
    this.renderer?.draw(scene, camera);
    this.frameDistance.emit(distance);
    this.govern(scene, camera, time);
    if (this.drawn++ === 0) this.ready.set(true);
    if (this.drawn % PUBLISH_EVERY === 0) this.frames.set(this.drawn);
  }

  /** Tells the governor how long the frame took, and draws less if it says so. */
  private govern(scene: Scene, camera: PerspectiveCamera, now: number): void {
    const tier = this.governor.frame(this.lastFrameAt ? now - this.lastFrameAt : 0);
    this.lastFrameAt = now;
    if (tier === this.quality()) return;
    this.quality.set(tier);
    const { pixelRatio, distance } = QUALITY_TIERS[tier];
    this.renderer?.pixelRatio(pixelRatio);
    camera.far = this.reach.far * distance;
    camera.updateProjectionMatrix();
    // The haze comes in with the distance, so nothing is cut off sharp at the far edge.
    const haze = scene.fog as Fog | null;
    if (haze) {
      haze.near = this.reach.hazeFrom * distance;
      haze.far = this.reach.hazeTo * distance;
    }
  }

  private stop(): void {
    this.destroyed = true;
    this.lessMotion?.removeEventListener('change', this.motionChanged);
    this.renderer?.stop();
    this.renderer = null;
    this.observer?.disconnect();
    this.observer = null;
    this.disposables.disposeAll();
  }
}
