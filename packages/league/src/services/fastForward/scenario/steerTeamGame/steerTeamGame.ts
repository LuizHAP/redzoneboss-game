import type { AttemptLimits, MeetsNeed, SteerResult } from './types';
import type { BackgroundGameSimulationFacade } from '../../../backgroundGameSimulation/backgroundGameSimulationFacade';

// Attempt n of a game plays variation n - 1, so its first attempt is the game a calendar run plays.
export async function steerTeamGame(
  facade: BackgroundGameSimulationFacade,
  gameId: string,
  meets: MeetsNeed,
  tried: number,
  limits: AttemptLimits
): Promise<SteerResult> {
  const started = performance.now();
  let attempts = 0;
  for (let variation = tried; ; variation++) {
    if (variation >= limits.perGame) return { kind: 'exhausted', tried: variation, attempts };
    if (attempts >= limits.perCall || performance.now() - started >= limits.budgetMs) {
      return { kind: 'pending', tried: variation, attempts };
    }
    const { kept } = await facade.finishLiveGame(gameId, { seedVariation: variation, keep: meets });
    attempts += 1;
    if (kept) return { kind: 'kept', variation, steered: variation > 0, attempts };
  }
}
