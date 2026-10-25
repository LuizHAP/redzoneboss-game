import type { ProspectBand, ProspectKind, ProspectStatus } from './types';

import type { ChipTone } from '@admin/components/stateChip/types';

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  new: 'Novo',
  dm_sent: 'DM enviada',
  follow_up: 'Follow-up',
  replied: 'Respondeu',
  accepted: 'Aceitou',
  declined: 'Recusou',
  stalled: 'Parado',
};

export const STATUS_TONES: Record<ProspectStatus, ChipTone> = {
  new: 'info',
  dm_sent: 'pending',
  follow_up: 'pending',
  replied: 'info',
  accepted: 'good',
  declined: 'bad',
  stalled: 'neutral',
};

export const KIND_LABELS: Record<ProspectKind, string> = {
  fan_page: 'Fan page',
  podcast: 'Podcast',
  fantasy: 'Fantasy',
  creator: 'Criador',
  video: 'Vídeo',
};

export const BAND_LABELS: Record<ProspectBand, string> = {
  '0-1k': 'até 1 mil',
  '1k-10k': '1 a 10 mil',
  '10k-50k': '10 a 50 mil',
  '50k+': 'acima de 50 mil',
};
