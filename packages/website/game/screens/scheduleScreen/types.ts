import type { HubGame } from '@endzone/shared/types/hub';

import type { ScheduleGame } from '@game/server/data/schedule/types';
import type {
  CurrentSeason,
  PlayoffBracketRead,
  PlayoffSeedingRead,
} from '@game/server/data/season/types';

export interface ScheduleScreenProps {
  season: CurrentSeason | null;
  week: number;
  games: ScheduleGame[];
  seeding: PlayoffSeedingRead | null;
  bracket: PlayoffBracketRead | null;
  calendar: { upcoming: HubGame[]; results: HubGame[] } | null;
}

export type ScheduleTab = 'schedule' | 'playoffs';
