import type { Campaign, SignupOrigin } from './types';

export function signupOrigin(campaign: Campaign): SignupOrigin {
  return {
    source: campaign.ref ?? campaign.utmSource ?? 'website',
    utmMedium: campaign.utmMedium ?? null,
    utmCampaign: campaign.utmCampaign ?? null,
    utmContent: campaign.utmContent ?? null,
  };
}
