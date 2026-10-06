import type { BackgroundGameWorker, GameHighlight } from './types';

/** A game of the week as the scoreboard shows it. */
export interface WeekScoreboardGame {
  id: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: string;
  status: 'in_progress' | 'completed';
  lastPlayDescription?: string;
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: GameHighlight;
}

/** Reads a game's scoreboard line from its worker alone, without touching the database. */
export function scoreboardGame(worker: BackgroundGameWorker): WeekScoreboardGame {
  const minutes = Math.floor(worker.timeRemaining / 60);
  const seconds = worker.timeRemaining % 60;
  return {
    id: worker.gameId,
    homeScore: worker.homeScore,
    awayScore: worker.awayScore,
    quarter: worker.quarter,
    timeRemaining: `${minutes}:${seconds.toString().padStart(2, '0')}`,
    status: worker.isCompleted ? 'completed' : 'in_progress',
    ...(worker.lastPlayDescription !== undefined
      ? { lastPlayDescription: worker.lastPlayDescription }
      : {}),
    ...(worker.lastScoringTeam !== undefined ? { lastScoringTeam: worker.lastScoringTeam } : {}),
    ...(worker.lastHighlight !== undefined ? { lastHighlight: worker.lastHighlight } : {}),
  };
}
