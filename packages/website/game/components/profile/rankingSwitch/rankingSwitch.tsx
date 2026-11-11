'use client';

import { useState, useTransition } from 'react';

import type { RankingSwitchProps } from './types';

import { Card } from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';
import { setRankingVisibility } from '@game/server/actions/setRankingVisibility';

export function RankingSwitch({ visible: initial }: RankingSwitchProps) {
  const [visible, setVisible] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !visible;
    setVisible(next);
    setError(null);
    startTransition(async () => {
      const result = await setRankingVisibility({ visible: next });
      if (!result.ok) {
        setVisible(!next);
        setError(result.message ?? 'Could not change your ranking visibility. Try again.');
      }
    });
  };

  return (
    <Card
      data-testid="ranking-visibility-card"
      className="flex flex-wrap items-center justify-between gap-4 p-4 md:col-span-2"
    >
      <div className="min-w-0 flex-1 basis-80">
        <h2
          id="ranking-visibility-title"
          className="text-sm font-semibold uppercase tracking-wider"
        >
          Coach ranking
        </h2>
        <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
          Show my username and points on the public ranking. If you leave, you disappear from every
          board and keep your points for when you come back.
        </p>
        {error !== null && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={visible}
        aria-labelledby="ranking-visibility-title"
        disabled={pending}
        onClick={toggle}
        className="inline-flex min-h-11 items-center gap-2.5 font-bold disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className={cn(
            'relative inline-block h-6 w-11 rounded-full transition-colors',
            visible ? 'bg-primary' : 'bg-muted-foreground/40'
          )}
        >
          <span
            className={cn(
              'absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white transition-all',
              visible ? 'right-[3px]' : 'left-[3px]'
            )}
          />
        </span>
        {visible ? 'Visible' : 'Hidden'}
      </button>
    </Card>
  );
}
