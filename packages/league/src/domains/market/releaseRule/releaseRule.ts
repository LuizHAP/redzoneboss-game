import type { ReleaseReason } from '@endzone/shared/types/market';

import { MINIMUM_ACTIVE } from '../marketThresholds/marketThresholds';

export interface ReleaseRoster {
  activeCount: number;
  releasing: { position: string; active: boolean };
  sameActivePositionCount: number;
}

const LAST_ONLY: Record<string, ReleaseReason> = { QB: 'last_qb', K: 'last_k', P: 'last_p' };

export function releaseRule(roster: ReleaseRoster): ReleaseReason | null {
  if (!roster.releasing.active) return null;
  const last = LAST_ONLY[roster.releasing.position];
  if (last !== undefined && roster.sameActivePositionCount <= 1) return last;
  if (roster.activeCount - 1 < MINIMUM_ACTIVE) return 'min_active';
  return null;
}
