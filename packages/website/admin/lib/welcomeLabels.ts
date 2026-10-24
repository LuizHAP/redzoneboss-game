import type { WelcomeState } from './types';

import type { ChipTone } from '@admin/components/stateChip/types';

export const WELCOME_LABELS: Record<WelcomeState | 'none', { label: string; tone: ChipTone }> = {
  none: { label: 'Não enviado', tone: 'neutral' },
  sending: { label: 'Enviando', tone: 'pending' },
  sent: { label: 'Enviado', tone: 'pending' },
  delayed: { label: 'Atrasado', tone: 'pending' },
  delivered: { label: 'Entregue', tone: 'good' },
  bounced: { label: 'Voltou', tone: 'bad' },
  complained: { label: 'Marcado como spam', tone: 'bad' },
  failed: { label: 'Falhou', tone: 'bad' },
};
