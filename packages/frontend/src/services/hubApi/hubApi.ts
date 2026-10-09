import { API_BASE_URL } from '@endzone/shared/constants/app';
import type { HubSnapshot } from '@endzone/shared/types/hub';

import type { HubEnvelope } from './types';

export async function fetchHubSnapshot(teamId: string): Promise<HubSnapshot> {
  const response = await fetch(`${API_BASE_URL}/hub/${teamId}`);
  const body = (await response.json().catch(() => null)) as HubEnvelope | null;

  if (!response.ok || body?.success !== true || !body.data) {
    throw new Error(body?.error?.message ?? `Request failed with status ${response.status}`);
  }
  return body.data;
}
