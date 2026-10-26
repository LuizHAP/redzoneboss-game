/**
 * Last step of the advance flow: close the week by its number, so a repeated call cannot advance
 * the season twice.
 */

import type { AdvanceWeekResult } from './types';

import { advanceWeek } from '@game/server/actions/season/advanceWeek';

const DONE_MESSAGES: Record<string, string> = {
  playoffs_started: 'The playoffs are set!',
  round_scheduled: 'On to the next round!',
  season_completed: 'The season is over!',
};

export interface AdvanceSeasonWeekParams {
  week: number;
  setMessage: (message: string) => void;
}

export async function advanceSeasonWeek({
  week,
  setMessage,
}: AdvanceSeasonWeekParams): Promise<AdvanceWeekResult> {
  setMessage('Advancing to next week...');
  const result = await advanceWeek({ week });
  if (result.ok) {
    setMessage(
      DONE_MESSAGES[result.data.transition ?? 'none'] ??
        `Advanced to Week ${result.data.currentWeek}!`
    );
    return { ok: true, week: result.data.currentWeek };
  }
  console.error('[LiveGame] Failed to advance week:', result.error, result.message);
  setMessage('Error advancing week');
  return { ok: false, message: result.message ?? 'Error advancing week' };
}
