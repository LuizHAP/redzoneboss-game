import type { TeamSide, WordPart } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';

export type TeamOf = (side: TeamSide) => TeamInfo | null;

export interface TeamLineProps {
  parts: WordPart[];
  teamOf: TeamOf;
}
