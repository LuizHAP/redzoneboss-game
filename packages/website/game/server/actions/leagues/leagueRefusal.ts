import type { LeagueRefusalCode } from '@endzone/shared/types/leagues';

import { ActionRefusal } from '../actionRefusal';

import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

export function leagueRefusal(code: LeagueRefusalCode): ActionRefusal {
  return new ActionRefusal('not_allowed', leagueRefusalMessage(code), undefined, code);
}
