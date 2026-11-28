import type { SeasonCardFormat } from '@endzone/shared/types/seasonCard';

import type { FormatLayout } from './types';

const LAYOUT: Record<SeasonCardFormat, FormatLayout> = {
  square: { padding: 56, gap: 24 },
  story: { padding: 80, gap: 44 },
};

export function formatLayout(format: SeasonCardFormat): FormatLayout {
  return LAYOUT[format];
}
