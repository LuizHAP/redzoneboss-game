import type { BackgroundGameWorker } from './types';
import type { WorkerOrchestrationService } from './workerOrchestrationService';

const QUARTER_SECONDS = 900;
// A background game needs a play or two per live play; this only stops one that never ends.
const MAX_PLAYS_PER_SYNC = 200;

function elapsedSeconds(worker: Pick<BackgroundGameWorker, 'quarter' | 'timeRemaining'>): number {
  return (worker.quarter - 1) * QUARTER_SECONDS + (QUARTER_SECONDS - worker.timeRemaining);
}

/**
 * Plays the week's background games up to the live game's clock. They follow the game the
 * user is playing rather than wall time, so they end together however fast the user plays.
 * Once it is over they are played to their end, overtime included.
 */
export async function syncBackgroundGames(
  liveWorker: BackgroundGameWorker,
  orchestration: WorkerOrchestrationService,
  executeBackgroundPlay: (gameId: string) => Promise<void>
): Promise<void> {
  orchestration.pauseWeekSimulation(liveWorker.week);
  const target = liveWorker.isCompleted ? Number.POSITIVE_INFINITY : elapsedSeconds(liveWorker);

  for (const gameId of orchestration.getWeekGameIds(liveWorker.week) ?? []) {
    for (let play = 0; play < MAX_PLAYS_PER_SYNC; play++) {
      const worker = orchestration.getWorker(gameId);
      if (worker === undefined || worker.isCompleted || elapsedSeconds(worker) >= target) break;
      await executeBackgroundPlay(gameId);
    }
  }
}
