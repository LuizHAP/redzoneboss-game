/**
 * Last step of the advance flow: close the week by its number, so a repeated call cannot advance
 * the season twice.
 */

import type { AdvanceWeekResult } from './types';

export interface AdvanceSeasonWeekParams {
  apiUrl: string;
  week: number;
  setMessage: (message: string) => void;
}

interface AdvanceWeekEnvelope {
  success?: boolean;
  data?: { currentWeek?: number };
  error?: { message?: string };
  message?: string;
}

export async function advanceSeasonWeek({
  apiUrl,
  week,
  setMessage,
}: AdvanceSeasonWeekParams): Promise<AdvanceWeekResult> {
  setMessage('Advancing to next week...');
  console.log('[LiveGame] Calling advance-week endpoint...');
  const advanceResponse = await fetch(`${apiUrl}/schedule/advance-week`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ week }),
  });

  console.log('[LiveGame] Advance-week response status:', advanceResponse.status);
  const advanceData = (await advanceResponse
    .json()
    .catch(() => null)) as AdvanceWeekEnvelope | null;

  if (advanceResponse.ok && advanceData?.success === true) {
    const newWeek = advanceData.data?.currentWeek ?? week + 1;
    console.log('[LiveGame] Successfully advanced to week:', newWeek);
    setMessage(`Advanced to Week ${newWeek}!`);
    return { ok: true, week: newWeek };
  }

  if (advanceResponse.ok) {
    console.error('[LiveGame] Advance-week returned error:', advanceData?.message);
    setMessage('Failed to advance week');
  } else {
    console.error(
      '[LiveGame] Failed to advance week. Status:',
      advanceResponse.status,
      'Error:',
      advanceData
    );
    setMessage('Error advancing week');
  }
  return { ok: false, message: advanceData?.error?.message ?? 'Error advancing week' };
}
