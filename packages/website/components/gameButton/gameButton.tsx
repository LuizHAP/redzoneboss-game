'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { gameButtonLabel } from './gameButtonLabel';
import type { GameButtonProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { trackEvent } from '@/lib/analytics/trackEvent';
import { cn } from '@/lib/utils';

const PLACEMENT = {
  header: 'inline-flex h-[38px] px-4 font-semibold',
  top: 'h-[52px] px-[26px] text-[17px] font-semibold tracking-[0.12em]',
} as const;

export function GameButton({ hasSession, placement }: GameButtonProps) {
  const pathname = usePathname();
  const label = gameButtonLabel(hasSession);
  return (
    <Link
      href={gamePaths.entry}
      onClick={() =>
        trackEvent('link_clicked', {
          from_page: pathname || '/',
          to_page: gamePaths.entry,
          link_url: gamePaths.entry,
          link_target: placement,
          link_text: label,
        })
      }
      className={cn(
        siteButtonVariants({ tone: 'red' }),
        'font-display uppercase',
        PLACEMENT[placement]
      )}
    >
      {label}
    </Link>
  );
}
