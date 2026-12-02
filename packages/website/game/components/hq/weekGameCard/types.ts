import type {
  HubGame,
  HubRecord,
  HubSeason,
  HubSeasonResult,
  HubTeam,
  HubWeekCard,
} from '@endzone/shared/types/hub';
import type { LeagueWeekView } from '@endzone/shared/types/leagues';
import type { RenewalLeaving } from '@endzone/shared/types/renewal';

import type { PlayoffCardActions } from './components/playoffChoicesAction/types';

import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface WeekGameCardProps {
  weekCard: HubWeekCard;
  team: HubTeam;
  season: HubSeason;
  record: HubRecord;
  lastResult: HubGame | null;
  seasonResult: HubSeasonResult | null;
  onOpenGame: (gameId: string) => void;
  onAdvance: () => void;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
  playoff?: PlayoffCardActions;
  draftOpen?: boolean;
  renewalsLeaving?: RenewalLeaving[];
  seasonCard?: OwnSeasonCard | null | undefined;
  league?: LeagueWeekView | null;
}
