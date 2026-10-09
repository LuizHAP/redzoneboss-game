import { API_BASE_URL } from '@endzone/shared/constants/app';

export async function resetSeason(): Promise<void> {
  if (
    !confirm(
      'Are you sure you want to reset the season? This will delete all games and team stats. This action cannot be undone.'
    )
  ) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/schedule/reset-season`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (response.ok) {
      const data = (await response.json()) as { success?: boolean; message?: string };
      if (data.success === true) {
        alert('Season reset successfully! The page will now reload to reflect the changes.');
        window.location.reload();
      } else {
        alert(`Failed to reset season: ${data.message ?? 'Unknown error'}`);
      }
    } else {
      alert('Failed to reset season: Server error');
    }
  } catch (error) {
    console.error('Error resetting season:', error);
    alert('Failed to reset season: Network error');
  }
}
