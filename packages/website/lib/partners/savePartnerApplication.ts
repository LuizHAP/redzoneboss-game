import { cleanCampaign } from '@/lib/campaign/readCampaign';
import { signupOrigin } from '@/lib/campaign/signupOrigin';
import { createApiClient } from '@/lib/supabase/api';
import type { PartnerApplicationFormData } from '@/lib/validations';

export type SaveResult = 'saved' | 'duplicate' | 'failed';

interface RequestInfo {
  ipAddress: string;
  userAgent: string;
  campaign: Record<string, unknown>;
}

export async function savePartnerApplication(
  application: PartnerApplicationFormData,
  { ipAddress, userAgent, campaign }: RequestInfo
): Promise<SaveResult> {
  const { error } = await createApiClient()
    .from('partner_applications')
    .insert({
      name: application.name,
      email: application.email,
      profile_url: application.profileUrl,
      platform: application.platform,
      audience: application.audience,
      message: application.message === '' ? null : (application.message ?? null),
      consented_at: new Date().toISOString(),
      source: signupOrigin(cleanCampaign(campaign)).source,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

  if (error === null) return 'saved';
  if (error.code === '23505') return 'duplicate';
  console.error('Partner application error:', error);
  return 'failed';
}
