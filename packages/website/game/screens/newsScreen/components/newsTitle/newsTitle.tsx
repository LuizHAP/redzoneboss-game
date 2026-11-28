import Link from 'next/link';

import { splitTitleByPlayers } from './splitTitleByPlayers';
import type { NewsTitleProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

const LINK =
  'underline decoration-foreground/40 decoration-1 underline-offset-[3px] hover:text-primary hover:decoration-primary hover:decoration-2 focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** The title with each player's name as a link to his page; the whole title when no name is in it */
export function NewsTitle({ title, players }: NewsTitleProps) {
  return (
    <>
      {splitTitleByPlayers(title, players ?? []).map((segment, index) =>
        segment.kind === 'player' ? (
          <Link key={index} href={gamePaths.player(segment.playerId, 'news')} className={LINK}>
            {segment.text}
          </Link>
        ) : (
          segment.text
        )
      )}
    </>
  );
}
