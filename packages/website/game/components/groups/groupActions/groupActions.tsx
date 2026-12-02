import Link from 'next/link';

import { buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

const ACTION = 'min-w-0 flex-1 px-4 font-bold sm:flex-none';

export function GroupActions() {
  return (
    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
      <Link href={gamePaths.groupsNew} className={cn(buttonVariants({ size: 'lg' }), ACTION)}>
        Criar grupo
      </Link>
      <Link
        href={gamePaths.groupsJoin()}
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), ACTION)}
      >
        Entrar com código
      </Link>
      <Link
        href={gamePaths.leagueNew}
        className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), ACTION)}
      >
        {LEAGUE_TEXTS.groupAction}
      </Link>
    </div>
  );
}
