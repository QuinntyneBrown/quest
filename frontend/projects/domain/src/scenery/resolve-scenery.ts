import type { Scenery } from '@quest/api';

/**
 * The scenery a rider's next ride goes through: the one they chose last, if Quest still ships
 * it, otherwise the first in the list. `null` only when there are no sceneries at all.
 */
export function resolveScenery(
  rider: { readonly sceneryId: string | null } | null,
  sceneries: readonly Scenery[],
): Scenery | null {
  return sceneries.find((scenery) => scenery.id === rider?.sceneryId) ?? sceneries[0] ?? null;
}
