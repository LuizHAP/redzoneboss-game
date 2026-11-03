import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import { AccountMenu } from './components/accountMenu/accountMenu';
import type { GameHeaderProps } from './types';

import { ThemeSwitcher } from '@game/components/themeSwitcher/themeSwitcher';
import { Button } from '@game/components/ui/button/button';
import { useAuth } from '@game/lib/auth';
import { gamePaths } from '@game/navigation/gamePaths';

import { Wordmark } from '@/components/wordmark/wordmark';

export function GameHeader({ isAdmin, username }: GameHeaderProps) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href={gamePaths.entry} className="flex items-center">
          <Wordmark size="footer" className="text-foreground" />
        </Link>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="outline" size="sm" asChild className="text-xs sm:text-sm">
              <a href="/admin">
                <ShieldCheck className="mr-1 h-4 w-4" />
                Admin
              </a>
            </Button>
          )}
          {user !== null && <AccountMenu username={username} />}
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
