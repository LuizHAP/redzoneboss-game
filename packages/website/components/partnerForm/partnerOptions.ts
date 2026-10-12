import type { PARTNER_AUDIENCES, PARTNER_PLATFORMS } from '@/lib/validations';

export const PLATFORM_LABELS: Record<(typeof PARTNER_PLATFORMS)[number], string> = {
  x: 'X',
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  twitch: 'Twitch',
  podcast: 'Podcast',
  outra: 'Outra',
};

export const AUDIENCE_LABELS: Record<(typeof PARTNER_AUDIENCES)[number], string> = {
  'ate-1k': 'Até 1 mil',
  '1k-10k': '1 a 10 mil',
  '10k-50k': '10 a 50 mil',
  '50k-mais': 'Mais de 50 mil',
};
