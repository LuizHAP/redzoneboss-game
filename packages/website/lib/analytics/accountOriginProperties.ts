import type { AccountOriginProperties } from './eventProperties';

import type { AccountOrigin } from '@/lib/campaign/types';

export function accountOriginProperties(origin: AccountOrigin | null): AccountOriginProperties {
  return {
    utm_source: origin?.utmSource ?? null,
    utm_medium: origin?.utmMedium ?? null,
    utm_campaign: origin?.utmCampaign ?? null,
    referrer_domain: origin?.referrerDomain ?? null,
  };
}
