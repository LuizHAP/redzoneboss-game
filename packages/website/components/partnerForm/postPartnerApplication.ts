import { loadCampaign } from '@/lib/campaign/campaignStore';
import type { PartnerApplicationFormData } from '@/lib/validations';

export async function postPartnerApplication(data: PartnerApplicationFormData): Promise<boolean> {
  const response = await fetch('/api/partners', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, ...loadCampaign() }),
  });
  return response.ok;
}
