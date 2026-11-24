import Link from 'next/link';

import type { NewsTitleProps } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

const LINK =
  'underline decoration-foreground/40 decoration-1 underline-offset-[3px] hover:text-primary hover:decoration-primary hover:decoration-2 focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** The title with its player's name as a link to his page; the whole title when the name is gone */
export function NewsTitle({ title, players }: NewsTitleProps) {
  const player = players?.[0];
  if (!player) return <>{title}</>;
  const href = gamePaths.player(player.id, 'news');
  const at = title.indexOf(player.name);
  if (at < 0) {
    return (
      <Link href={href} className={LINK}>
        {title}
      </Link>
    );
  }
  return (
    <>
      {title.slice(0, at)}
      <Link href={href} className={LINK}>
        {player.name}
      </Link>
      {title.slice(at + player.name.length)}
    </>
  );
}
