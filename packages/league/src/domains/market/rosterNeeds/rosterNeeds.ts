import type { RosterNeed, RosterNeedKind } from '@endzone/shared/types/rosterNeeds';

import { teamNeedDetails, type NeedPlayer } from '../../draft/teamNeeds/teamNeeds';
import { weekOneShortfall } from '../weekOneShortfall/weekOneShortfall';

export const NEED_ORDER: Record<RosterNeedKind, number> = { week1: 0, starter: 1, backup: 2 };

export function rosterNeeds(active: NeedPlayer[]): RosterNeed[] {
  const weekOne = weekOneShortfall(active.map((player) => player.position))?.missing ?? [];
  const needs: RosterNeed[] = weekOne.map((position) => ({ position, kind: 'week1' }));
  for (const [position, detail] of teamNeedDetails(active)) {
    if (weekOne.includes(position)) continue;
    if (detail.missingStarters > 0) needs.push({ position, kind: 'starter' });
    else if (detail.missingBackups > 0) needs.push({ position, kind: 'backup' });
  }
  return needs.sort((a, b) => NEED_ORDER[a.kind] - NEED_ORDER[b.kind]);
}
