import type { HubSeason, HubSnapshot, HubWeekCard } from '@endzone/shared/types/hub';

import type { WeekGameCardProps } from '@game/components/hq/weekGameCard/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface HqContentProps {
  snapshot: HubSnapshot & { season: HubSeason; weekCard: HubWeekCard };
  bracket?: PlayoffBracketRead | null;
  cardActions: Pick<
    WeekGameCardProps,
    'onOpenGame' | 'onAdvance' | 'isAdvancing' | 'advanceMessage' | 'failure' | 'playoff'
  >;
}
