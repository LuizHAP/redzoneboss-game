import { API_BASE_URL } from '@endzone/shared/constants/app';

export async function startSeason(): Promise<void> {
  const createResponse = await fetch(`${API_BASE_URL}/schedule/season`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year: new Date().getFullYear(), setAsCurrent: true }),
  });

  if (!createResponse.ok) {
    throw new Error('Failed to create season');
  }

  const createData = (await createResponse.json()) as { data: { season: { id: string } } };
  const newSeason = createData.data.season;

  const generateResponse = await fetch(`${API_BASE_URL}/schedule/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      seasonId: newSeason.id,
      startDate: new Date().toISOString(),
    }),
  });

  if (!generateResponse.ok) {
    throw new Error('Failed to generate schedule');
  }
}
