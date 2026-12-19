import type { Look } from '@quest/api';

/**
 * The look a rider is drawn with: the one they chose, if Quest still ships it, otherwise the
 * first in the list. `null` only when there are no looks at all.
 */
export function resolveLook(
  rider: { readonly lookId: string | null } | null,
  looks: readonly Look[],
): Look | null {
  return looks.find((look) => look.id === rider?.lookId) ?? looks[0] ?? null;
}
