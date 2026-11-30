import Link from 'next/link';

import { gamePaths } from '@game/navigation/gamePaths';

import { Wordmark } from '@/components/wordmark/wordmark';

export function InviteHeader() {
  return (
    <header className="flex h-14 items-center justify-between border-b px-4">
      <Link href={gamePaths.site} aria-label="Redzone Boss home" className="flex items-center">
        <Wordmark size="footer" className="text-foreground" />
      </Link>
      <span className="text-[13px] text-muted-foreground">redzoneboss.com/group/…</span>
    </header>
  );
}
