import type { TeamSummary } from '@game/server/data/league/types';
import type { ScheduleGame } from '@game/server/data/schedule/types';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface BracketGridProps {
  bracket: PlayoffBracketRead;
  userTeamId?: string;
  className?: string;
}

export type BracketSlot =
  | { kind: 'game'; game: ScheduleGame }
  | { kind: 'bye'; team: TeamSummary }
  | { kind: 'open'; label: [string, string] };

export interface BracketColumn {
  key: string;
  title: string;
  subtitle: string;
  slots: BracketSlot[];
  isSuperBowl?: boolean;
}
