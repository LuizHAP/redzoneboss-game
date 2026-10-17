import type { BackgroundGameWorker } from './types';

const QUARTER_SECONDS = 900;

/** Game-clock seconds gone since kickoff, the moment the week's other games follow. */
export function elapsedSeconds(
  worker: Pick<BackgroundGameWorker, 'quarter' | 'timeRemaining'>
): number {
  return (worker.quarter - 1) * QUARTER_SECONDS + (QUARTER_SECONDS - worker.timeRemaining);
}
