import { ChevronDown, CircleHelp, Lightbulb, Loader2, LogOut, Sparkles, User } from 'lucide-react';
import Link from 'next/link';

import type { AccountMenuProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { useAuth } from '@game/lib/auth';
import { gamePaths } from '@game/navigation/gamePaths';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdownMenu/dropdownMenu';
import { trackEvent } from '@/lib/analytics/trackEvent';
import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function AccountMenu({ username }: AccountMenuProps) {
  const { isLoading, signOut } = useAuth();
  const name = username ?? 'Account';

  const handleSignOut = async () => {
    trackEvent('feature_used', { feature: 'header.sign_out' });
    const { error } = await signOut();
    if (error === null) {
      // A full load, so the site's header renders again without the session.
      window.location.assign(gamePaths.site);
    }
  };

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) trackEvent('feature_used', { feature: 'header.account_menu' });
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          data-testid="account-menu"
          className="max-w-[9rem] gap-1.5 text-xs sm:max-w-[14rem] sm:text-sm"
        >
          <User className="h-4 w-4 shrink-0" />
          <span className="truncate">{name}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href={gamePaths.profile}
            onClick={() => trackEvent('feature_used', { feature: 'header.profile_link' })}
          >
            <User className="mr-2 h-4 w-4" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={gamePaths.help}
            onClick={() => trackEvent('feature_used', { feature: 'header.help_link' })}
          >
            <CircleHelp className="mr-2 h-4 w-4" />
            Help
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={gamePaths.aboutWhatsNew}
            onClick={() => trackEvent('feature_used', { feature: 'header.whats_new_link' })}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            What&apos;s new
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={gamePaths.ideas}
            onClick={() => trackEvent('feature_used', { feature: 'header.ideas_link' })}
          >
            <Lightbulb className="mr-2 h-4 w-4" />
            {ideaMessages.menuItem}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          data-testid="logout-button"
          disabled={isLoading}
          onSelect={() => {
            void handleSignOut();
          }}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing out...
            </>
          ) : (
            <>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
