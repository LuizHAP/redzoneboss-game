import type { ProspectBand, ProspectChannel, ProspectKind, ProspectStatus } from './types';

import type { ChipTone } from '@admin/components/stateChip/types';

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  new: 'Novo',
  dm_sent: 'DM enviada',
  follow_up: 'Follow-up',
  replied: 'Respondeu',
  accepted: 'Aceitou',
  declined: 'Recusou',
  stalled: 'Parado',
  qualified: 'Qualificado',
  approved: 'Aprovado',
  contacted: 'Contatado',
  do_not_contact: 'Não contatar',
};

export const STATUS_TONES: Record<ProspectStatus, ChipTone> = {
  new: 'info',
  dm_sent: 'pending',
  follow_up: 'pending',
  replied: 'info',
  accepted: 'good',
  declined: 'bad',
  stalled: 'neutral',
  qualified: 'info',
  approved: 'good',
  contacted: 'pending',
  do_not_contact: 'bad',
};

export const KIND_LABELS: Record<ProspectKind, string> = {
  fan_page: 'Fan page',
  podcast: 'Podcast',
  fantasy: 'Fantasy',
  creator: 'Criador',
  video: 'Vídeo',
  player: 'Jogador',
  community: 'Comunidade',
  media: 'Mídia',
};

export const BAND_LABELS: Record<ProspectBand, string> = {
  '0-1k': 'até 1 mil',
  '1k-10k': '1 a 10 mil',
  '10k-50k': '10 a 50 mil',
  '50k+': 'acima de 50 mil',
  unknown: 'não verificado',
};

export const CHANNEL_LABELS: Record<ProspectChannel, string> = {
  x: 'X',
  discord: 'Discord',
  reddit: 'Reddit',
  forum: 'Fórum',
  steam: 'Steam',
  podcast: 'Podcast',
  youtube: 'YouTube',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  site: 'Site',
  other: 'Outro',
};
