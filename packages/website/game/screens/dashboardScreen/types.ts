import type { EmployedOfferView } from '@endzone/shared/types/job';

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
}
