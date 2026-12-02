'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { WorldSwitchProps } from './types';

import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';
import { switchWorld } from '@game/server/actions/leagues/switchWorld';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

const SEGMENT =
  'inline-flex h-9 items-center px-3 text-sm font-semibold first:rounded-l-md last:rounded-r-md border';

export function WorldSwitch({ active, leagueName, hasSolo }: WorldSwitchProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [noSolo, setNoSolo] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const go = async (world: 'league' | 'solo') => {
    if (world === active) return;
    if (world === 'solo' && hasSolo === false) return setNoSolo(true);
    setProblem(null);
    setNoSolo(false);
    setPending(true);
    const result = await switchWorld({ world });
    setPending(false);
    if (result.ok) {
      router.push(gamePaths.dashboard);
      return router.refresh();
    }
    if (result.code === 'no_solo_career') return setNoSolo(true);
    setProblem(result.message ?? LEAGUE_TEXTS.failed);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label="Mundo" className="inline-flex">
        {(['league', 'solo'] as const).map((world) => (
          <button
            key={world}
            type="button"
            aria-pressed={world === active}
            disabled={pending}
            title={world === 'league' ? leagueName : undefined}
            onClick={() => {
              void go(world);
            }}
            className={cn(
              SEGMENT,
              world === active ? 'bg-primary text-primary-foreground' : 'bg-card'
            )}
          >
            {world === 'league' ? LEAGUE_TEXTS.switchLeague : LEAGUE_TEXTS.switchSolo}
          </button>
        ))}
      </div>
      {noSolo && (
        <p className="text-[13px] text-muted-foreground">
          {LEAGUE_TEXTS.noSoloCareer}{' '}
          <Link href={gamePaths.franchise} className="font-semibold underline">
            {LEAGUE_TEXTS.pickTeam}
          </Link>
        </p>
      )}
      {problem !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {problem}
        </p>
      )}
    </div>
  );
}
