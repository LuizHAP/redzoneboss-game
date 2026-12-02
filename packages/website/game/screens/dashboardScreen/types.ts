import type { EmployedOfferView } from '@endzone/shared/types/job';
import type { LeagueWeekView } from '@endzone/shared/types/leagues';

import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface DashboardScreenProps {
  /** The season's bracket, read only once the season is complete. */
  bracket?: PlayoffBracketRead | null;
  agenda: Agenda | null;
  employedOffer?: EmployedOfferView | null;
  readId: string;
  /** The season's share card, read only once the season is complete. */
  seasonCard?: OwnSeasonCard | null | undefined;
  /** The friends league's week, for a member playing it. */
  league?: LeagueWeekView | null;
}
