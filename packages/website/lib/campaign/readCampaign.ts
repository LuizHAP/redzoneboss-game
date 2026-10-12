import type { Campaign } from './types';

const REF = /^[a-z0-9-]{2,40}$/;
const UTM_MAX = 100;
const UTM_PARAMS = {
  utmSource: 'utm_source',
  utmMedium: 'utm_medium',
  utmCampaign: 'utm_campaign',
  utmContent: 'utm_content',
} as const;

function cleanUtm(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= UTM_MAX ? trimmed : undefined;
}

export function cleanCampaign(values: Record<string, unknown>): Campaign {
  const campaign: Campaign = {};
  const ref = typeof values.ref === 'string' ? values.ref.toLowerCase() : '';
  if (REF.test(ref)) campaign.ref = ref;
  for (const key of Object.keys(UTM_PARAMS) as (keyof typeof UTM_PARAMS)[]) {
    const value = cleanUtm(values[key]);
    if (value !== undefined) campaign[key] = value;
  }
  return campaign;
}

export function readCampaign(search: string): Campaign | null {
  const params = new URLSearchParams(search);
  const campaign = cleanCampaign({
    ref: params.get('ref'),
    ...Object.fromEntries(
      Object.entries(UTM_PARAMS).map(([key, param]) => [key, params.get(param)])
    ),
  });
  return Object.keys(campaign).length > 0 ? campaign : null;
}
