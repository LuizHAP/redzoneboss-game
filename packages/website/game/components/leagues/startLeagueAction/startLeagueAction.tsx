'use client';

import { LEAGUE_MIN_HUMANS } from '@endzone/shared/constants/leagues';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { StartLeagueActionProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { startLeague } from '@game/server/actions/leagues/startLeague';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function StartLeagueAction({ groupId, humans }: StartLeagueActionProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const enough = humans >= LEAGUE_MIN_HUMANS;

  const start = async () => {
    setProblem(null);
    setPending(true);
    const result = await startLeague({ groupId });
    setPending(false);
    if (result.ok) return router.refresh();
    setProblem(result.message ?? LEAGUE_TEXTS.failed);
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        size="lg"
        className="self-start px-4 font-bold"
        disabled={!enough || pending}
        onClick={() => {
          void start();
        }}
      >
        {LEAGUE_TEXTS.start}
      </Button>
      {!enough && <p className="text-[13px] text-muted-foreground">{LEAGUE_TEXTS.startDisabled}</p>}
      {problem !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {problem}
        </p>
      )}
    </div>
  );
}
