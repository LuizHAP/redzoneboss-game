import { Loader2 } from 'lucide-react';
import Link from 'next/link';

import { ThemeSwitcher } from '@game/components/themeSwitcher/themeSwitcher';
import { Button } from '@game/components/ui/button/button';
import { useAuth } from '@game/lib/auth';
import { gamePaths } from '@game/navigation/gamePaths';

export function GameHeader() {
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
        <Link href={gamePaths.entry} className="flex items-center gap-2">
          <img src="/logo.png" alt="Redzone Boss" className="h-7 w-7" />
          <span className="font-bold text-foreground">Redzone Boss</span>
        </Link>
        <div className="flex items-center gap-2">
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
