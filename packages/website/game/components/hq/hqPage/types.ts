import type { EmployedOfferView } from '@endzone/shared/types/job';

import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface HqPageProps {
  bracket: PlayoffBracketRead | null;
  agenda: Agenda | null;
  employedOffer?: EmployedOfferView | null;
  readId: string;
  seasonCard?: OwnSeasonCard | null | undefined;
}
