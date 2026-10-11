import Link from 'next/link';

import { gameButtonLabel } from './gameButtonLabel';
import type { GameButtonProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { cn } from '@/lib/utils';

const PLACEMENT = {
  header: 'hidden h-[38px] px-4 font-semibold min-[760px]:inline-flex',
  top: 'h-[52px] px-[22px] text-[17px] font-medium tracking-[0.12em]',
} as const;

export function GameButton({ hasSession, placement }: GameButtonProps) {
  return (
    <Link
      href={gamePaths.entry}
      className={cn(
        siteButtonVariants({ tone: 'outline' }),
        'font-display uppercase',
        PLACEMENT[placement]
      )}
    >
      {gameButtonLabel(hasSession)}
    </Link>
  );
}
