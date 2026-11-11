import { MINIMUM_ACTIVE } from '@endzone/league/domains/market/marketThresholds/marketThresholds';
import type { ReleaseReason } from '@endzone/shared/types/market';

export const RELEASE_REASON_TEXT: Record<ReleaseReason, string> = {
  min_active: `Your active roster needs at least ${MINIMUM_ACTIVE} players. Sign someone before releasing him.`,
  last_qb: 'He is your last quarterback. Sign another one before releasing him.',
  last_k: 'He is your last kicker. Sign another one before releasing him.',
  last_p: 'He is your last punter. Sign another one before releasing him.',
  not_on_team: 'He is no longer on your team.',
};
