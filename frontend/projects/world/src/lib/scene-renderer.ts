import { type Camera, type Scene, WebGPURenderer } from 'three/webgpu';
import type { DrawBackend } from '../support/draw-backend';
import type { Disposables } from './disposables';

/**
 * The scene's renderer: Three.js's `WebGPURenderer`, which draws with WebGPU where the browser
 * has it and with its WebGL 2 backend where it has not. One animation loop drives it, and it
 * is disposed with everything else the scene made.
 */
export class SceneRenderer {
  private constructor(
    private readonly renderer: WebGPURenderer,
    /** Which backend is drawing. */
    readonly backend: DrawBackend,
  ) {}

  /**
   * Starts a renderer on the canvas with the backend the device was found to have. It rejects
   * if that backend cannot be started after all.
   */
  static async create(
    canvas: HTMLCanvasElement,
    backend: DrawBackend,
    disposables: Disposables,
  ): Promise<SceneRenderer> {
    const renderer = new WebGPURenderer({
      canvas,
      antialias: true,
      powerPreference: 'low-power',
      forceWebGL: backend === 'webgl2',
    });
    // Held before it is started, so that a start that fails still lets go of what it took.
    disposables.add(renderer);
    await renderer.init();
    const webgpu = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
    return new SceneRenderer(renderer, webgpu ? 'webgpu' : 'webgl2');
  }

  private width = 1;
  private height = 1;

  /** Fits the drawing to the canvas's box. The canvas's own style is left to the stylesheet. */
  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setSize(this.width, this.height, false);
  }

  /**
   * Sets the most device pixels drawn for each CSS pixel: never more than the screen has, and
   * fewer when the quality governor asks, which is the first thing given up to stay on time.
   */
  pixelRatio(most: number): void {
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, most));
    this.renderer.setSize(this.width, this.height, false);
  }

  /** Calls `frame` before each repaint, until `stop()`. */
  start(frame: (timestamp: number) => void): void {
    void this.renderer.setAnimationLoop(frame);
  }

  stop(): void {
    void this.renderer.setAnimationLoop(null);
  }

  draw(scene: Scene, camera: Camera): void {
    this.renderer.render(scene, camera);
  }
}
