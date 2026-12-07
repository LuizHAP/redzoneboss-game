import { useState } from 'react';

import type { PlayerPhotoProps, PlayerPhotoSize } from './types';

import { playerPhotoUrl } from '@game/lib/roster/playerPhotoUrl';
import { cn } from '@game/lib/utils';

const SIZES: Record<PlayerPhotoSize, { box: string; px: number; number: string }> = {
  sm: { box: 'h-10 w-10', px: 40, number: 'text-base' },
  lg: { box: 'h-24 w-24', px: 96, number: 'text-4xl' },
};

export function PlayerPhoto({
  player,
  size = 'sm',
  fallback = 'number',
  className,
}: PlayerPhotoProps) {
  const [brokenLink, setBrokenLink] = useState<string | null>(null);
  const { box, px, number } = SIZES[size];
  const link = player.photoUrl ?? null;

  if (link !== null && link !== '' && link !== brokenLink) {
    return (
      <img
        src={playerPhotoUrl(link, px * 2)}
        alt={`${player.firstName} ${player.lastName}`}
        width={px}
        height={px}
        loading="lazy"
        onError={() => setBrokenLink(link)}
        className={cn(
          'shrink-0 rounded-full border bg-muted object-cover object-top',
          box,
          className
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-display font-bold text-muted-foreground',
        box,
        number,
        className
      )}
    >
      {fallback === 'initials'
        ? `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`.toUpperCase()
        : player.number}
    </span>
  );
}
