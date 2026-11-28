import type { SeasonCardFormat } from '@endzone/shared/types/seasonCard';

export const SEASON_CARD_SIZES: Record<SeasonCardFormat, { width: 1080; height: 1080 | 1920 }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

export function readSeasonCardFormat(value: string): SeasonCardFormat | null {
  return value === 'square' || value === 'story' ? value : null;
}
