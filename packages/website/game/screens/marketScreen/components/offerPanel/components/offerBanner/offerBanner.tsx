import type { OfferBannerProps } from './types';

import type { BannerTone } from '@game/lib/market/offerOutcome';
import { cn } from '@game/lib/utils';

const TONES: Record<BannerTone, { box: string; title: string }> = {
  good: {
    box: 'border-green-500/40 bg-green-500/10',
    title: 'text-green-700 dark:text-green-400',
  },
  mid: { box: 'border-amber-500/40 bg-amber-500/10', title: 'text-amber-700 dark:text-amber-400' },
  bad: { box: 'border-red-500/40 bg-red-500/10', title: 'text-red-700 dark:text-red-400' },
};

export function OfferBanner({ banner }: OfferBannerProps) {
  const tone = TONES[banner.tone];
  return (
    <div role="status" className={cn('rounded-lg border px-3.5 py-3', tone.box)}>
      <div className={cn('font-display text-base font-bold uppercase tracking-wide', tone.title)}>
        {banner.title}
      </div>
      <p className="mt-1 text-sm">{banner.text}</p>
    </div>
  );
}
