import type { HubSeason, HubSnapshot, HubWeekCard } from '@endzone/shared/types/hub';

import type { WeekGameCardProps } from '@game/components/hq/weekGameCard/types';

export interface HqContentProps {
  snapshot: HubSnapshot & { season: HubSeason; weekCard: HubWeekCard };
  cardActions: Pick<
    WeekGameCardProps,
    'onOpenGame' | 'onAdvance' | 'isAdvancing' | 'advanceMessage' | 'failure'
  >;
}
