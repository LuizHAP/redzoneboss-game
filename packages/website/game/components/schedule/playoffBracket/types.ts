import type { PlayoffBracketRead, PlayoffSeedingRead } from '@game/server/data/season/types';

export interface PlayoffBracketProps {
  seeding: PlayoffSeedingRead | null;
  bracket: PlayoffBracketRead | null;
  seasonId?: string;
  userTeamId?: string;
}
