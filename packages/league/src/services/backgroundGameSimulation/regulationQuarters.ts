import type { BackgroundGameWorker } from './types';

export const REGULATION_QUARTERS = 4;

export function regulationQuartersOf(worker: Pick<BackgroundGameWorker, 'regulationQuarters'>) {
  return worker.regulationQuarters ?? REGULATION_QUARTERS;
}
