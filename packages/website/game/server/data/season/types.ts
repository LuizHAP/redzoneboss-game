import type { Season } from '@endzone/database/schema/seasons';
import type { ConferenceSeeding } from '@endzone/league/services/season/types';

import type { TeamSummary } from '../league/types';
import type { ScheduleGame } from '../schedule/types';

export type CurrentSeason = Omit<Season, 'currentWeek'> & { currentWeek: number };

export interface PlayoffSeedingRead {
  afc: ConferenceSeeding['seeding'];
  nfc: ConferenceSeeding['seeding'];
}

export interface PlayoffBracketRead {
  wildCard: ScheduleGame[];
  divisional: ScheduleGame[];
  conference: ScheduleGame[];
  superBowl: ScheduleGame[];
  // Every playoff team's seed by team id, and the 1 seeds that rest through the Wild Card round.
  seeds: Record<string, number>;
  byes: TeamSummary[];
}
