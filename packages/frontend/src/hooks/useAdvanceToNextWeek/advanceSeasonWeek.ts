/**
 * Step 3 of the post-game flow: roll the season to the next week.
 *
 * The user is returned to the dashboard either way — a failed advance still
 * navigates back rather than stranding them on the final screen.
 */

export interface AdvanceSeasonWeekParams {
  apiUrl: string;
  setMessage: (message: string) => void;
  goToDashboard: () => void;
}

export async function advanceSeasonWeek({
  apiUrl,
  setMessage,
  goToDashboard,
}: AdvanceSeasonWeekParams): Promise<void> {
  setMessage('Advancing to next week...');
  console.log('[LiveGame] Calling advance-week endpoint...');
  const advanceResponse = await fetch(`${apiUrl}/schedule/advance-week`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  console.log('[LiveGame] Advance-week response status:', advanceResponse.status);

  if (advanceResponse.ok) {
    const advanceData = await advanceResponse.json();
    console.log('[LiveGame] Advance-week response data:', advanceData);

    if (advanceData.success) {
      const newWeek = advanceData.data?.currentWeek || advanceData.data?.season?.currentWeek;
      console.log('[LiveGame] Successfully advanced to week:', newWeek);
      setMessage(`Advanced to Week ${newWeek}!`);
    } else {
      console.error('[LiveGame] Advance-week returned error:', advanceData.message);
      setMessage('Failed to advance week');
    }
  } else {
    const errorText = await advanceResponse.text();
    console.error(
      '[LiveGame] Failed to advance week. Status:',
      advanceResponse.status,
      'Error:',
      errorText
    );
    setMessage('Error advancing week');
  }

  // Navigate back to dashboard after a short delay (even if the advance failed)
  setTimeout(() => {
    goToDashboard();
  }, 1000);
}
