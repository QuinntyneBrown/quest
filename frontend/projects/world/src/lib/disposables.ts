/** Anything the scene makes that holds memory on the graphics card until it is told to let go. */
export interface Disposable {
  dispose(): void;
}

/**
 * Everything the scene has made that must be disposed: each geometry, material, texture, render
 * target and the renderer is added as it is made, and all of them are let go together when the
 * rider leaves. One list, so nothing made is forgotten.
 */
export class Disposables {
  private readonly held: Disposable[] = [];

  /** How many things are held. */
  get size(): number {
    return this.held.length;
  }

  /** Holds a thing to dispose later, and gives it back so it can be used where it is made. */
  add<T extends Disposable>(thing: T): T {
    this.held.push(thing);
    return thing;
  }

  /**
   * Disposes everything held, last made first, and holds nothing afterwards. One thing that
   * fails to dispose does not keep the rest.
   */
  disposeAll(): void {
    for (const thing of this.held.splice(0).reverse()) {
      try {
        thing.dispose();
      } catch {
        // It is gone as far as the scene can make it; the others still go.
      }
    }
  }
}
