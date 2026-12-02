import type { LeagueClubOption } from '@endzone/shared/types/leagues';

import type { CreatedLeague } from '@game/server/actions/leagues/types';

export interface CreateLeagueFormProps {
  clubs: LeagueClubOption[];
  defaultTime: string;
  username: string;
  onCreated: (league: CreatedLeague) => void;
  done: boolean;
}
