import Link from 'next/link';

import { gameButtonLabel } from './gameButtonLabel';
import type { GameButtonProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

import { Button } from '@/components/ui/button/button';
import { isGameOpen } from '@/lib/gameAvailability';
import { readGameSession } from '@/lib/readGameSession';

export async function GameButton({ lang, size = 'lg' }: GameButtonProps) {
  if (!(await isGameOpen())) {
    return null;
  }

  const hasSession = await readGameSession();

  return (
    <Button asChild size={size}>
      <Link href={gamePaths.entry}>{gameButtonLabel(lang, hasSession)}</Link>
    </Button>
  );
}
