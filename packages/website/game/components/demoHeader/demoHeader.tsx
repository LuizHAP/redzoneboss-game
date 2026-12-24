import Link from 'next/link';

import { gamePaths } from '@game/navigation/gamePaths';

import { Wordmark } from '@/components/wordmark/wordmark';

export function DemoHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4">
        <Link href={gamePaths.site} aria-label="Redzone Boss home" className="flex items-center">
          <Wordmark size="footer" className="text-foreground" />
        </Link>
      </div>
    </header>
  );
}
