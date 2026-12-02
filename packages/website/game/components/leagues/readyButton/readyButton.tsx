'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { ReadyButtonProps } from './types';

import { ConfirmPanel } from '@game/components/groups/confirmPanel/confirmPanel';
import { Button } from '@game/components/ui/button/button';
import { setReady } from '@game/server/actions/leagues/setReady';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function ReadyButton({ groupId, week, ready, gameState, againstHuman }: ReadyButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(againstHuman ? 'human' : 'own');
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const gameOpen = gameState === 'unplayed' || gameState === 'inProgress';

  const send = async (nextReady: boolean, confirmPlay: boolean) => {
    setProblem(null);
    setPending(true);
    const result = await setReady({ groupId, week, ready: nextReady, confirmPlay });
    setPending(false);
    setConfirming(false);
    if (!result.ok) {
      setProblem(result.message ?? LEAGUE_TEXTS.failed);
      if (result.code === 'week_closed') router.refresh();
      return;
    }
    if ('needsConfirmation' in result.data) {
      setAsking(result.data.againstHuman ? 'human' : 'own');
      return setConfirming(true);
    }
    router.refresh();
  };

  if (confirming) {
    return (
      <ConfirmPanel
        title={
          asking === 'human' ? LEAGUE_TEXTS.confirmAiPlaysVsHuman : LEAGUE_TEXTS.confirmAiPlays
        }
        body=""
        confirmLabel={LEAGUE_TEXTS.ready}
        tone="primary"
        pending={pending}
        onConfirm={() => {
          void send(true, true);
        }}
        onCancel={() => setConfirming(false)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        size="lg"
        variant={ready ? 'outline' : 'default'}
        className="self-start px-4 font-bold"
        disabled={pending}
        onClick={() => {
          if (ready) void send(false, false);
          else if (gameOpen) {
            setAsking(againstHuman ? 'human' : 'own');
            setConfirming(true);
          } else void send(true, false);
        }}
      >
        {ready ? LEAGUE_TEXTS.undo : LEAGUE_TEXTS.ready}
      </Button>
      {problem !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {problem}
        </p>
      )}
    </div>
  );
}
