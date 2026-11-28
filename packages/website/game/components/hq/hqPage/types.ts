import type { Agenda } from '@game/server/data/hub/agenda/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';
import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface HqPageProps {
  bracket: PlayoffBracketRead | null;
  agenda: Agenda | null;
  readId: string;
  seasonCard?: OwnSeasonCard | null | undefined;
}
