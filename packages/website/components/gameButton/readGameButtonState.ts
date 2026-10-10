import type { GameButtonState } from './types';

import { isGameOpen } from '@/lib/gameAvailability';
import { readGameSession } from '@/lib/readGameSession';

export async function readGameButtonState(): Promise<GameButtonState | null> {
  if (!(await isGameOpen())) {
    return null;
  }
  return { hasSession: await readGameSession() };
}
