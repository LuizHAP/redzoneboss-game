import type { OpenInjury } from '../../repositories/injury/types';

const PLACED = ['active', 'inactive', 'practice_squad'];
const LEAVING = ['active', 'inactive', 'practice_squad'];

// Only a hurt player goes to injured reserve; a player on it stays until his injury has healed and
// four weeks have passed since he went there. Players placed before injuries existed have no row
// and move as they always did.
export function irMoveBlockedBy(
  from: string,
  to: string,
  injury: OpenInjury | null
): string | null {
  if (to === 'injured_reserve' && from !== 'injured_reserve') {
    if (!PLACED.includes(from)) return null;
    return injury === null || injury.weeksLeft + (injury.seasonEnding ? 1 : 0) === 0
      ? 'Only an injured player can be placed on injured reserve.'
      : null;
  }
  if (from === 'injured_reserve' && LEAVING.includes(to) && injury?.activateBlockedBy != null) {
    return `Can't activate yet: ${injury.activateBlockedBy}.`;
  }
  return null;
}
