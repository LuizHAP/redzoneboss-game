/**
 * Week Scoreboard Types
 */

export interface WeekGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  homeTeamAbbr: string;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeScore: number;
  awayScore: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  quarter?: number;
  timeRemaining?: number;
  isUserGame: boolean;
  lastScoringTeam?: 'home' | 'away';
}

export interface WeekScoreboardProps {
  games: WeekGame[];
  currentWeek: number;
  className?: string;
}
