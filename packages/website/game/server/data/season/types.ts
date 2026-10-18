import type { Season } from '@endzone/database/schema/seasons';
import type { ConferenceSeeding } from '@endzone/league/services/season/playoffHelper';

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
}
