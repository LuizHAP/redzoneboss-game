/**
 * Week Scoreboard Types
 */

import type { TeamMarkTeam } from '@game/components/team/teamMark/types';
import type { BackgroundGame } from '@game/lib/gamePlay/types';

export interface WeekGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  homeTeamAbbr: string;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeTeam: TeamMarkTeam;
  awayTeam: TeamMarkTeam;
  homeScore: number;
  awayScore: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  quarter?: number;
  timeRemaining?: number;
  isUserGame: boolean;
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: BackgroundGame['lastHighlight'];
}

export interface WeekScoreboardProps {
  games: WeekGame[];
  currentWeek: number;
  className?: string;
}
