import type { TeamMarkProps } from '@game/components/team/teamMark/types';

export type ScheduleTeamView = TeamMarkProps['team'] & { id: string };

export interface ScheduleGameView {
  id: string;
  homeTeam: ScheduleTeamView | null;
  awayTeam: ScheduleTeamView | null;
  stadium?: { name: string } | null;
  scheduledDate: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  homeScore: number;
  awayScore: number;
  quarter?: number | null;
  timeRemaining?: string | null;
}
