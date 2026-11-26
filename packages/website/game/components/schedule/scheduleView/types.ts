import type { HubGame } from '@endzone/shared/types/hub';

import type { ScheduleGame } from '@game/server/data/schedule/types';
import type { CurrentSeason } from '@game/server/data/season/types';

export interface ScheduleViewProps {
  season: CurrentSeason | null;
  selectedWeek: number;
  games: ScheduleGame[];
  teamId?: string;
  calendar?: { upcoming: HubGame[]; results: HubGame[] } | null;
}
