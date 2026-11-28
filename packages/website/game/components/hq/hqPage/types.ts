import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface HqPageProps {
  bracket: PlayoffBracketRead | null;
  agenda: Agenda | null;
  readId: string;
}
