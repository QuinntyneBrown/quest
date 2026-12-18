import { type Route, type RouteCatalog, RouteError } from '@quest/api';
import { isRoute, validateRoute } from '../engine/validate-route';

/** As much of `fetch` as the catalog uses, so a unit test can give it files of its own. */
export type FetchJson = (path: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

const INDEX = 'routes/index.json';

/** Reads a file shipped with Quest, from its own origin and nowhere else. */
const fetchShipped: FetchJson = (path) => fetch(new URL(path, document.baseURI));

/**
 * The routes shipped with Quest: `routes/index.json` lists them, and each is a file beside it.
 * Each file is validated again as it is read, and the routes are kept for the session, so a
 * ride never waits on them twice.
 */
export class HttpRouteCatalog implements RouteCatalog {
  private routes: Promise<Route[]> | null = null;

  constructor(private readonly fetchJson: FetchJson = fetchShipped) {}

  list(): Promise<Route[]> {
    return (this.routes ??= this.load().catch((error: unknown) => {
      // Routes that could not be read are read again on the next try.
      this.routes = null;
      throw error;
    }));
  }

  async get(id: string): Promise<Route | null> {
    return (await this.list()).find((route) => route.id === id) ?? null;
  }

  private async load(): Promise<Route[]> {
    const index = await this.read(INDEX, '');
    const ids = (index as { routes?: unknown } | null)?.routes;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string'))
      throw new RouteError('unavailable', '', 'routes');
    return Promise.all(ids.map((id: string) => this.route(id)));
  }

  private async route(id: string): Promise<Route> {
    const file = await this.read(`routes/${id}.json`, id);
    const refusal = validateRoute(file);
    if (refusal) throw new RouteError(refusal.code, id, refusal.field);
    if (!isRoute(file) || file.id !== id) throw new RouteError('missing', id, 'id');
    return file;
  }

  private async read(path: string, routeId: string): Promise<unknown> {
    try {
      const response = await this.fetchJson(path);
      if (response.ok) return await response.json();
    } catch {
      // Offline, or not JSON: either way the file is not there to be read.
    }
    throw new RouteError('unavailable', routeId, '');
  }
}
