import Link from 'next/link';

import type { GroupListItemProps } from './types';
import { OwnerPill } from '../ownerPill/ownerPill';

import { Badge } from '@game/components/ui/badge/badge';
import { gamePaths } from '@game/navigation/gamePaths';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function GroupListItem({ group }: GroupListItemProps) {
  const members = `${group.memberCount} ${group.memberCount === 1 ? 'membro' : 'membros'}`;
  return (
    <li className="flex min-h-16 items-center gap-3 border-t px-4 py-1.5 first:border-t-0 sm:px-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-lg font-semibold tracking-wide">{group.name}</span>
          {group.league === true && <Badge variant="outline">{LEAGUE_TEXTS.groupBadge}</Badge>}
          {group.isOwner && <OwnerPill />}
        </div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {group.weekPosition === null
            ? members
            : `${members} · você é o ${group.weekPosition}º da semana`}
        </p>
      </div>
      <Link
        href={gamePaths.group(group.id)}
        aria-label={`Abrir ${group.name}`}
        className="inline-flex h-11 items-center whitespace-nowrap text-sm font-bold text-red-600 hover:underline dark:text-red-400"
      >
        Abrir →
      </Link>
    </li>
  );
}
