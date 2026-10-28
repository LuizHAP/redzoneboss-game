import type { TeamSummary } from '@game/server/data/league/types';

export interface TeamPickerProps {
  teams: TeamSummary[];
  team1Id: string;
  team2Id: string;
  headToHead: { team1Wins: number; team2Wins: number; ties: number } | null;
  onTeam1Change: (teamId: string) => void;
  onTeam2Change: (teamId: string) => void;
}
