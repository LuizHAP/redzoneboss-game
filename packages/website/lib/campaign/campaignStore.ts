import { cleanCampaign } from './readCampaign';
import type { Campaign } from './types';

const KEY = 'rzb-campaign';

// Private windows and blocked site data make sessionStorage throw; the visit then just has no
// campaign.
export function saveCampaign(campaign: Campaign): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(campaign));
  } catch {
    // nothing to keep
  }
}

export function loadCampaign(): Campaign {
  try {
    const stored = sessionStorage.getItem(KEY);
    const parsed: unknown = stored === null ? null : JSON.parse(stored);
    return parsed !== null && typeof parsed === 'object'
      ? cleanCampaign(parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
