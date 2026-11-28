import { externalReferrerDomain, isHostName } from './externalReferrerDomain';
import { cleanCampaign, readCampaign } from './readCampaign';
import type { AccountOrigin } from './types';

function withoutEmail(value: string | undefined): string | null {
  return value === undefined || value.includes('@') ? null : value;
}

function originOrNull(origin: AccountOrigin): AccountOrigin | null {
  return Object.values(origin).some((value) => value !== null) ? origin : null;
}

export function readAccountOrigin(
  search: string,
  referrer: string,
  ownHost: string
): AccountOrigin | null {
  const campaign = readCampaign(search) ?? {};
  return originOrNull({
    utmSource: withoutEmail(campaign.ref ?? campaign.utmSource),
    utmMedium: withoutEmail(campaign.utmMedium),
    utmCampaign: withoutEmail(campaign.utmCampaign),
    referrerDomain: externalReferrerDomain(referrer, ownHost),
  });
}

export function cleanAccountOrigin(values: unknown): AccountOrigin | null {
  if (values === null || typeof values !== 'object' || Array.isArray(values)) return null;
  const fields = values as Record<string, unknown>;
  const campaign = cleanCampaign({
    utmSource: fields.utmSource,
    utmMedium: fields.utmMedium,
    utmCampaign: fields.utmCampaign,
  });
  const domain = fields.referrerDomain;
  return originOrNull({
    utmSource: withoutEmail(campaign.utmSource),
    utmMedium: withoutEmail(campaign.utmMedium),
    utmCampaign: withoutEmail(campaign.utmCampaign),
    referrerDomain: typeof domain === 'string' && isHostName(domain) ? domain : null,
  });
}
