import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface SeasonBracketProps {
  bracket: PlayoffBracketRead;
  teamId: string;
}
