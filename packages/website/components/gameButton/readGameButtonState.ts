import { connection } from 'next/server';
import { cache } from 'react';

import type { GameButtonState } from './types';

import { isGameOpen } from '@/lib/gameAvailability';
import { readGameSession } from '@/lib/readGameSession';

// Once per request, so the header and the top section agree. The flag's cache reads the clock,
// which cacheComponents only allows after request data.
export const readGameButtonState = cache(async (): Promise<GameButtonState | null> => {
  await connection();
  if (!(await isGameOpen())) {
    return null;
  }
  return { hasSession: await readGameSession() };
});
