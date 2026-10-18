import { createSeason } from '@game/server/actions/season/createSeason';

export async function startSeason(): Promise<void> {
  const result = await createSeason();
  if (!result.ok) {
    throw new Error(result.message ?? 'Failed to start the season');
  }
}
