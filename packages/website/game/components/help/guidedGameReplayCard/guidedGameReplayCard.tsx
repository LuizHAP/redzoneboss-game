'use client';

import * as React from 'react';

import type { ReplayCardState } from './types';

import { cn } from '@game/lib/utils';
import { replayGuidedGame } from '@game/server/actions/me/replayGuidedGame';

import { trackEvent } from '@/lib/analytics/trackEvent';

const LINES: Partial<Record<ReplayCardState, string>> = {
  done: 'Pronto. As dicas aparecem no seu próximo jogo ao vivo.',
  failed: 'Não deu certo. Tente de novo.',
};

/** The Help card that brings the guided first game back for the next live game. */
export function GuidedGameReplayCard() {
  const [state, setState] = React.useState<ReplayCardState>('idle');
  const line = LINES[state];

  const replay = async () => {
    trackEvent('feature_used', { feature: 'help.guided_game_replay' });
    setState('saving');
    const answer = await replayGuidedGame().catch(() => null);
    setState(answer?.ok === true ? 'done' : 'failed');
  };

  return (
    <section className="rounded-lg border border-l-[3px] border-l-[#dc2626] bg-card p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_240px]">
          <h2 className="mb-1 font-display text-lg font-semibold uppercase tracking-[0.3px]">
            Primeira partida guiada
          </h2>
          <p className="text-sm leading-[1.45] text-muted-foreground">
            Quatro dicas rápidas no começo de um jogo ao vivo: o snap, a jogada, o 4th down e a
            velocidade.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void replay();
          }}
          disabled={state === 'saving' || state === 'done'}
          className="min-h-11 min-w-24 rounded-md bg-[#dc2626] px-5 text-sm font-semibold text-white hover:bg-[#b91c1c] disabled:border disabled:bg-transparent disabled:text-muted-foreground disabled:opacity-60"
        >
          Rever
        </button>
      </div>
      {line !== undefined && (
        <p
          role="status"
          className={cn(
            'mt-3 border-t pt-3 text-sm font-medium',
            state === 'done' ? 'text-green-700 dark:text-green-400' : 'text-destructive'
          )}
        >
          {line}
        </p>
      )}
    </section>
  );
}
