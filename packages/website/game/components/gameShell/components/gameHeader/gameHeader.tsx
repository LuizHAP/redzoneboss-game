import { Loader2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import type { GameHeaderProps } from './types';

import { ThemeSwitcher } from '@game/components/themeSwitcher/themeSwitcher';
import { Button } from '@game/components/ui/button/button';
import { useAuth } from '@game/lib/auth';
import { gamePaths } from '@game/navigation/gamePaths';

import { Wordmark } from '@/components/wordmark/wordmark';

export function GameHeader({ isAdmin }: GameHeaderProps) {
  const { user, isLoading, signOut } = useAuth();

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error === null) {
      // A full load, so the site's header renders again without the session.
      window.location.assign(gamePaths.site);
    }
  };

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
          {user !== null && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void handleSignOut();
              }}
              disabled={isLoading}
              data-testid="logout-button"
              className="text-xs sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  <span className="hidden sm:inline">Signing out...</span>
                </>
              ) : (
                'Sign Out'
              )}
            </Button>
          )}
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
