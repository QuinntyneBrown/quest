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
import { PerspectiveCamera, type Scene } from 'three/webgpu';
import type { DrawBackend } from '../support/draw-backend';
import { Disposables } from './disposables';
import type { ScenePath } from './scene-path';
import { type FigureLook, RiderFigure } from './rider-figure';
import { SceneRenderer } from './scene-renderer';
import { loadScenery } from './scenery-loader';
import { buildTestScenery } from './test-scenery';

/** The camera rides this far behind the rider's place and this high, looking this far ahead. */
const CAMERA_BEHIND = 5.2;
const CAMERA_HEIGHT = 2.1;
const LOOK_AHEAD = 14;
const LOOK_HEIGHT = 1.1;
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
  /** The device could not start the scene. */
  readonly failed = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly disposables = new Disposables();
  private renderer: SceneRenderer | null = null;
  private observer: ResizeObserver | null = null;
  private destroyed = false;
  private drawn = 0;

  /** Whether the scene has drawn its first frame. */
  protected readonly ready = signal(false);
  /** Which backend draws it: `webgpu` or `webgl2`; `null` until it has started. */
  protected readonly backend = signal<DrawBackend | null>(null);
  /** What is being drawn: a scenery's ID, or `test` for the stand-in; `null` until it is. */
  protected readonly showing = signal<string | null>(null);
  /** The look the rider is drawn with, by its ID; `null` while no rider is drawn. */
  protected readonly riding = signal<string | null>(null);
  /** How many frames have been drawn, to the nearest 30. */
  protected readonly frames = signal(0);

  constructor() {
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
    const rider = look ? new RiderFigure(look, this.disposables) : null;
    if (rider) scene.add(rider.group);
    this.riding.set(look?.id ?? null);
    const camera = new PerspectiveCamera(58, 1, 0.5, scenery.far);
    const fit = () => {
      const { clientWidth, clientHeight } = canvas;
      renderer.resize(clientWidth, clientHeight);
      camera.aspect = clientWidth / Math.max(1, clientHeight);
      camera.updateProjectionMatrix();
    };
    fit();
    this.observer = new ResizeObserver(fit);
    this.observer.observe(canvas);
    renderer.start(() => this.frame(scene, camera, path, rider));
  }

  private frame(
    scene: Scene,
    camera: PerspectiveCamera,
    path: ScenePath,
    rider: RiderFigure | null,
  ): void {
    const distance = this.distance()();
    if (rider) {
      const at = path.pose(distance);
      rider.group.position.set(at.x, at.y, at.z);
      rider.group.rotation.y = at.heading;
      rider.turn(this.crank()());
    }
    const eye = path.pose(distance - CAMERA_BEHIND);
    const ahead = path.pose(distance + LOOK_AHEAD);
    camera.position.set(eye.x, eye.y + CAMERA_HEIGHT, eye.z);
    camera.lookAt(ahead.x, ahead.y + LOOK_HEIGHT, ahead.z);
    this.renderer?.draw(scene, camera);
    if (this.drawn++ === 0) this.ready.set(true);
    if (this.drawn % PUBLISH_EVERY === 0) this.frames.set(this.drawn);
  }

  private stop(): void {
    this.destroyed = true;
    this.renderer?.stop();
    this.renderer = null;
    this.observer?.disconnect();
    this.observer = null;
    this.disposables.disposeAll();
  }
}
