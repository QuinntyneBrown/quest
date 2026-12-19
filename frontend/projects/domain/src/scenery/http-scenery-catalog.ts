import { type Scenery, type SceneryCatalog, SceneryError } from '@quest/api';

/** As much of `fetch` as the catalog uses, so a unit test can give it a file of its own. */
export type FetchJson = (path: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

const INDEX = 'scenery/index.json';
const FIELDS = ['id', 'name', 'place', 'picture', 'thumbnail'] as const;

/** Reads a file shipped with Quest, from its own origin and nowhere else. */
const fetchShipped: FetchJson = (path) => fetch(new URL(path, document.baseURI));

/** Whether a value read from the list is a scenery whose picture is on Quest's own origin. */
function isScenery(value: unknown): value is Scenery {
  if (typeof value !== 'object' || value === null) return false;
  const scenery = value as Record<string, unknown>;
  return (
    FIELDS.every((field) => typeof scenery[field] === 'string' && scenery[field] !== '') &&
    // A relative address under scenery/: never another origin, never a scheme.
    /^scenery\/[\w.-]+$/.test(scenery['thumbnail'] as string) &&
    // The 3D files, if it has them, are a plain folder under scenery/ too.
    (scenery['assets'] === undefined ||
      (typeof scenery['assets'] === 'string' && /^scenery\/[\w-]+$/.test(scenery['assets'])))
  );
}

/**
 * The sceneries shipped with Quest, listed in `scenery/index.json`. The list is checked as it
 * is read and kept for the session. A list that cannot be read, is empty, repeats an ID or
 * holds anything that is not a scenery is refused whole.
 */
export class HttpSceneryCatalog implements SceneryCatalog {
  private sceneries: Promise<Scenery[]> | null = null;

  constructor(private readonly fetchJson: FetchJson = fetchShipped) {}

  list(): Promise<Scenery[]> {
    return (this.sceneries ??= this.load().catch((error: unknown) => {
      // A list that could not be read is read again on the next try.
      this.sceneries = null;
      throw error;
    }));
  }

  private async load(): Promise<Scenery[]> {
    let file: unknown = null;
    try {
      const response = await this.fetchJson(INDEX);
      if (response.ok) file = await response.json();
    } catch {
      // Offline, or not JSON: either way the list is not there to be read.
    }
    const listed = (file as { sceneries?: unknown } | null)?.sceneries;
    if (!Array.isArray(listed) || !listed.length || !listed.every(isScenery))
      throw new SceneryError('unavailable');
    if (new Set(listed.map((scenery) => scenery.id)).size !== listed.length)
      throw new SceneryError('unavailable');
    return listed.map(({ id, name, place, picture, thumbnail, assets }) => ({
      id,
      name,
      place,
      picture,
      thumbnail,
      ...(assets ? { assets } : {}),
    }));
  }
}
