'use client';

import { useEffect } from 'react';

import { saveCampaign } from '@/lib/campaign/campaignStore';
import { readCampaign } from '@/lib/campaign/readCampaign';

export function CampaignCapture() {
  useEffect(() => {
    const campaign = readCampaign(window.location.search);
    if (campaign !== null) saveCampaign(campaign);
  }, []);

  return null;
}
