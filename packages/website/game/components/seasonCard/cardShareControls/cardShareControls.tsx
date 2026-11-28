'use client';

import { useEffect, useRef, useState } from 'react';

import type { CardShareControlsProps } from './types';

import { buttonVariants } from '@game/components/ui/button/button';
import { useSeasonCardShare } from '@game/hooks/useSeasonCardShare/useSeasonCardShare';
import { cn } from '@game/lib/utils';

import { seasonCardFileName, seasonCardImagePath } from '@/lib/seasonCard/seasonCardLinks';

const FORMATS = ['square', 'story'] as const;
const COPIED_FOR_MS = 2000;

export function CardShareControls({
  cardId,
  year,
  place,
  labels,
  buttonClassName = buttonVariants({ variant: 'outline' }),
}: CardShareControlsProps) {
  const { shareUrl, copyLink, trackDownload } = useSeasonCardShare({ id: cardId, year }, place);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'refused'>('idle');
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (copy === 'refused') {
      field.current?.focus();
      field.current?.select();
    }
    if (copy !== 'copied') return;
    const timer = setTimeout(() => setCopy('idle'), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copy]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {FORMATS.map((format) => (
          <a
            key={format}
            href={seasonCardImagePath(cardId, format)}
            download={seasonCardFileName(year, format)}
            onClick={() => trackDownload(format)}
            className={cn(buttonClassName, 'flex-1')}
          >
            {format === 'square' ? labels.downloadSquare : labels.downloadStory}
          </a>
        ))}
      </div>
      <button
        type="button"
        className={buttonClassName}
        onClick={() => void copyLink().then(setCopy)}
      >
        {copy === 'copied' ? labels.copied : labels.copyLink}
      </button>
      {copy === 'refused' && (
        <input
          ref={field}
          readOnly
          aria-label={labels.copyFallback}
          value={shareUrl}
          className="h-10 w-full rounded-md border bg-transparent px-3 text-sm"
        />
      )}
    </div>
  );
}
