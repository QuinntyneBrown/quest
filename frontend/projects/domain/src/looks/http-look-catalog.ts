import { type Look, type LookCatalog, LookError } from '@quest/api';

/** As much of `fetch` as the catalog uses, so a unit test can give it a file of its own. */
export type FetchJson = (path: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

const FILE = 'looks.json';
const COLOUR = /^#[0-9a-f]{6}$/i;

/** Reads a file shipped with Quest, from its own origin and nowhere else. */
const fetchShipped: FetchJson = (path) => fetch(new URL(path, document.baseURI));

/** Whether a value read from the file is a look, with colours that are colours and no more. */
function isLook(value: unknown): value is Look {
  if (typeof value !== 'object' || value === null) return false;
  const look = value as Record<string, unknown>;
  return (
    typeof look['id'] === 'string' &&
    look['id'] !== '' &&
    typeof look['name'] === 'string' &&
    look['name'] !== '' &&
    (look['height'] === 'tall' || look['height'] === 'short') &&
    (look['build'] === 'muscular' || look['build'] === 'slim') &&
    typeof look['helmet'] === 'string' &&
    COLOUR.test(look['helmet']) &&
    typeof look['kit'] === 'string' &&
    COLOUR.test(look['kit'])
  );
}

/**
 * The looks shipped with Quest, in `looks.json`. The file is checked as it is read and kept
 * for the session. A file that cannot be read, is empty, repeats an ID or holds anything that
 * is not a look is refused whole. A colour is a six-digit hex colour and nothing else, since
 * it is put into a drawing.
 */
export class HttpLookCatalog implements LookCatalog {
  private looks: Promise<Look[]> | null = null;

  constructor(private readonly fetchJson: FetchJson = fetchShipped) {}

  list(): Promise<Look[]> {
    return (this.looks ??= this.load().catch((error: unknown) => {
      // A file that could not be read is read again on the next try.
      this.looks = null;
      throw error;
    }));
  }

  private async load(): Promise<Look[]> {
    let file: unknown = null;
    try {
      const response = await this.fetchJson(FILE);
      if (response.ok) file = await response.json();
    } catch {
      // Offline, or not JSON: either way the file is not there to be read.
    }
    const listed = (file as { looks?: unknown } | null)?.looks;
    if (!Array.isArray(listed) || !listed.length || !listed.every(isLook))
      throw new LookError('unavailable');
    if (new Set(listed.map((look) => look.id)).size !== listed.length)
      throw new LookError('unavailable');
    return listed.map(({ id, name, height, build, helmet, kit }) => ({
      id,
      name,
      height,
      build,
      helmet,
      kit,
    }));
  }
}
