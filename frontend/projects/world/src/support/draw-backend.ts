/** What the 3D scene can be drawn with on this device. */
export type DrawBackend = 'webgpu' | 'webgl2';

/** As much of WebGPU as the question needs. */
interface Gpu {
  requestAdapter(): Promise<unknown>;
}

/**
 * Which backend this browser can draw the 3D scene with: WebGPU if it has an adapter to give,
 * otherwise the WebGL 2 the renderer falls back to, otherwise `null`. A browser may have the
 * WebGPU API and no adapter behind it, so the adapter is asked for, not the API. It is asked
 * before the 3D library is fetched, so a device that cannot draw the scene never pays for it;
 * this file holds no 3D code itself.
 */
export async function drawBackend(): Promise<DrawBackend | null> {
  try {
    const gpu = (globalThis.navigator as { gpu?: Gpu } | undefined)?.gpu;
    if (gpu && (await gpu.requestAdapter())) return 'webgpu';
  } catch {
    // No WebGPU here: WebGL 2 may still do.
  }
  if (typeof document === 'undefined') return null;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    // The context was made only to ask the question: give it straight back.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl ? 'webgl2' : null;
  } catch {
    return null;
  }
}
