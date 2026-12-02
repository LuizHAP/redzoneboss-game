import { Check } from 'lucide-react';
import Link from 'next/link';

import type { LeagueInviteCardProps } from './types';
import { InviteCard } from '../../groups/inviteCard/inviteCard';

import { buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function LeagueInviteCard({ name, code, groupId }: LeagueInviteCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-green-600/10 text-green-700 dark:text-green-400"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
        <h2 className="font-display text-xl font-semibold">
          {LEAGUE_TEXTS.createdHeading}: {name}
        </h2>
      </div>
      <InviteCard groupId={groupId} code={code} owner={false} />
      <Link
        href={gamePaths.group(groupId)}
        className={cn(buttonVariants({ size: 'lg' }), 'self-start px-4 font-bold')}
      >
        {LEAGUE_TEXTS.lobbyHeading}
      </Link>
    </div>
  );
}
