'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import type { DraftHandlers } from './types';

import { autoPick } from '@game/server/actions/draft/autoPick';
import { makeDraftPick } from '@game/server/actions/draft/makeDraftPick';
import { passPick } from '@game/server/actions/draft/passPick';
import { simDraft } from '@game/server/actions/draft/simDraft';
import type { ActionResult } from '@game/server/actions/types';

export function useDraftActions(currentOverall: number | null): DraftHandlers {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (work: () => Promise<ActionResult<unknown>>) => {
    setError(null);
    start(async () => {
      const result = await work();
      if (result.ok) return;
      if (result.code === 'stale_pick') router.refresh();
      setError(result.message ?? 'The draft could not do that. Try again.');
    });
  };

  return {
    busy: pending,
    error,
    onDraft: (prospect) =>
      currentOverall !== null &&
      run(() => makeDraftPick({ overall: currentOverall, prospectId: prospect.id })),
    onAuto: () => currentOverall !== null && run(() => autoPick({ overall: currentOverall })),
    onPass: () => currentOverall !== null && run(() => passPick({ overall: currentOverall })),
    onSim: (mode) => run(() => simDraft({ mode })),
  };
}
