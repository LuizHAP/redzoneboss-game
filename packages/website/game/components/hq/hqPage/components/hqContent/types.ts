import type { HubSeason, HubSnapshot, HubWeekCard } from '@endzone/shared/types/hub';
import type { EmployedOfferView } from '@endzone/shared/types/job';
import type { LeagueWeekView } from '@endzone/shared/types/leagues';

import type { WeekGameCardProps } from '@game/components/hq/weekGameCard/types';
import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface HqContentProps {
  snapshot: HubSnapshot & { season: HubSeason; weekCard: HubWeekCard };
  agenda: Agenda;
  employedOffer?: EmployedOfferView | null;
  readId: string;
  bracket?: PlayoffBracketRead | null;
  seasonCard?: OwnSeasonCard | null | undefined;
  league?: LeagueWeekView | null;
  cardActions: Pick<
    WeekGameCardProps,
    'onOpenGame' | 'onAdvance' | 'isAdvancing' | 'advanceMessage' | 'failure' | 'playoff'
  >;
}
