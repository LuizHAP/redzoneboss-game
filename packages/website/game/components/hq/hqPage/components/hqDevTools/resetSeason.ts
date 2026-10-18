import { resetSeason as resetLeagueSeason } from '@game/server/actions/season/resetSeason';

export async function resetSeason(): Promise<void> {
  if (
    !confirm(
      'Are you sure you want to reset the season? This will delete all games and team stats. This action cannot be undone.'
    )
  ) {
    return;
  }

  const result = await resetLeagueSeason();
  if (result.ok) {
    alert('Season reset successfully!');
  } else {
    alert(`Failed to reset season: ${result.message ?? result.error}`);
  }
}
