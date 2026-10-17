import type { BackgroundGame } from './types';

/** A game of the week as the enhanced live status sends it. */
export interface LiveStatusGame {
  id: string;
  homeScore?: number;
  awayScore?: number;
  status: BackgroundGame['status'];
  quarter?: number;
  timeRemaining?: string;
  lastScoringTeam?: 'home' | 'away';
  lastHighlight?: BackgroundGame['lastHighlight'];
}

/** Updates a game of the week from the server's live status. */
export function mergeLiveStatus(game: BackgroundGame, updated: LiveStatusGame): BackgroundGame {
  const newHomeScore = updated.homeScore ?? 0;
  const newAwayScore = updated.awayScore ?? 0;

  // Detect who scored (if score changed)
  let lastScoringTeam: 'home' | 'away' | undefined;
  if (newHomeScore > game.homeScore) {
    lastScoringTeam = 'home';
  } else if (newAwayScore > game.awayScore) {
    lastScoringTeam = 'away';
  }

  // Use lastScoringTeam from enhanced data if available
  const scoringTeam = updated.lastScoringTeam || lastScoringTeam;

  const timeRemainingSec =
    updated.timeRemaining !== undefined && updated.timeRemaining !== ''
      ? parseInt(updated.timeRemaining.split(':')[0] ?? '0', 10) * 60 +
        parseInt(updated.timeRemaining.split(':')[1] ?? '0', 10)
      : 0;
  return {
    ...game,
    homeScore: newHomeScore,
    awayScore: newAwayScore,
    status: updated.status,
    ...(updated.quarter !== undefined ? { quarter: updated.quarter } : {}),
    timeRemaining: timeRemainingSec,
    ...(updated.status === 'in_progress' && scoringTeam !== undefined
      ? { lastScoringTeam: scoringTeam }
      : {}),
    ...(updated.lastHighlight ? { lastHighlight: updated.lastHighlight } : {}),
  };
}

/** The week's other games, each moved to the line the server sent for it. */
export function mergeWeek(games: BackgroundGame[], week: LiveStatusGame[]): BackgroundGame[] {
  return games.map((game) => {
    const synced = week.find((line) => line.id === game.id);
    return synced ? mergeLiveStatus(game, synced) : game;
  });
}
