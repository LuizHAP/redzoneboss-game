import type { SimulationGameState } from '@endzone/shared/types/simulation';

export function scoreSituation(
  gameState: SimulationGameState | null,
  side: 'home' | 'away' | null
) {
  if (gameState === null || side === null) return null;
  const { home, away } = gameState.score;
  return {
    quarter: gameState.clock.quarter,
    scoreDiff: side === 'home' ? home - away : away - home,
  };
}
