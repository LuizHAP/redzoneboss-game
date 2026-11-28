import type { SeasonCardPlace } from '@/lib/analytics/eventProperties';

export interface CardShareLabels {
  downloadSquare: string;
  downloadStory: string;
  copyLink: string;
  copied: string;
  copyFallback: string;
}

export interface CardShareControlsProps {
  cardId: string;
  year: number;
  place: SeasonCardPlace;
  labels: CardShareLabels;
  /** The look of each control, from the screen that shows them (the game or the site). */
  buttonClassName?: string;
}
