import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface DashboardScreenProps {
  /** The season's bracket, read only once the season is complete. */
  bracket?: PlayoffBracketRead | null;
  agenda: Agenda | null;
  readId: string;
}
