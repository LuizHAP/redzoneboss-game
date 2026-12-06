import type { AggressivenessLevel } from '@endzone/league/services/teamAggressiveness/types';

export const LEVEL_LABELS: Record<AggressivenessLevel | 'auto', string> = {
  auto: 'Automático',
  conservative: 'Conservador',
  balanced: 'Equilibrado',
  aggressive: 'Agressivo',
};
