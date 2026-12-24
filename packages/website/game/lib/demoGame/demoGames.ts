import type { DemoAnswer, DemoGameEntry, DemoTeamIds, StartedDemo } from './types';

// The server keeps nothing of a demo, so the browser holds each game's situation between steps.
const games = new Map<string, DemoGameEntry>();

function clockText(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Registers a started demo, and answers the call that ends it. */
export function beginDemoGame({ gameId, situation }: StartedDemo, teams: DemoTeamIds): () => void {
  games.set(gameId, {
    ...teams,
    gameId,
    situation,
    nextSnap: situation.playCount,
    gameState: {
      homeScore: situation.homeScore,
      awayScore: situation.awayScore,
      quarter: situation.quarter,
      timeRemaining: clockText(situation.timeRemaining),
      possession: situation.possession,
      isCompleted: situation.isCompleted,
    },
    nextDown: {
      down: situation.down,
      distance: situation.distance,
      yardLine: situation.yardLine,
    },
    plays: [],
    how: 'played',
    finishedSent: false,
  });
  return () => {
    games.delete(gameId);
  };
}

export function isDemoGame(gameId: string): boolean {
  return games.has(gameId);
}

export function demoGameOf(gameId: string): DemoGameEntry | undefined {
  return games.get(gameId);
}

export function recordDemoAnswer(gameId: string, answer: DemoAnswer): void {
  const game = games.get(gameId);
  if (game === undefined) return;
  const { plays, ...rest } = answer;
  games.set(gameId, { ...game, ...rest, plays: [...game.plays, ...plays] });
}

export function markDemoSimulated(gameId: string): void {
  const game = games.get(gameId);
  if (game !== undefined) games.set(gameId, { ...game, how: 'simulated' });
}

/** True the first time for a game, so its end is reported once. */
export function markDemoFinishedSent(gameId: string): boolean {
  const game = games.get(gameId);
  if (game === undefined || game.finishedSent) return false;
  games.set(gameId, { ...game, finishedSent: true });
  return true;
}
