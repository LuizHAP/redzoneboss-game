import type { ProspectChannel } from './types';

import { SITE_CONFIG } from '@/lib/constants';

export const PROSPECT_CAMPAIGN = 'prospeccao';

// utm_source repeats the ref because PostHog reads utm_*, not ref.
export function buildProspectLink(
  ref: string,
  channel: ProspectChannel,
  baseUrl: string = SITE_CONFIG.url
): string {
  const params = new URLSearchParams({
    ref,
    utm_source: ref,
    utm_medium: channel,
    utm_campaign: PROSPECT_CAMPAIGN,
  });
  return `${baseUrl}/?${params}`;
}
