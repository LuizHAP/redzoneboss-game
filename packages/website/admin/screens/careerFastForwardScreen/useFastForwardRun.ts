'use client';

import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';
import { useRef, useState } from 'react';

import type { DoneStep } from './types';

import { cancelFastForward } from '@admin/server/actions/careers/cancelFastForward';
import { fastForwardStep } from '@admin/server/actions/careers/fastForwardStep';
import { startFastForward } from '@admin/server/actions/careers/startFastForward';

export type RunState = 'idle' | 'running' | 'stopping' | 'done' | 'failed' | 'cancelled';

// One week per server call, one call at a time, so no call comes near the function time limit.
export function useFastForwardRun(careerId: string, alreadyRunning: boolean) {
  const [state, setState] = useState<RunState>('idle');
  const [steps, setSteps] = useState<DoneStep[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const stopping = useRef(false);

  async function loop() {
    setState('running');
    for (;;) {
      if (stopping.current) {
        await cancelFastForward({ careerId });
        setState('cancelled');
        return;
      }
      const result = await fastForwardStep({ careerId });
      if (!result.ok) {
        setMessage(result.message ?? 'O avanço parou.');
        setState('failed');
        return;
      }
      const step = result.data;
      // A week whose team game still needs attempts is called again; it is listed once closed.
      if (step.closed.kind !== 'pending') setSteps((done) => [...done, step]);
      if (step.done) {
        setState('done');
        return;
      }
    }
  }

  async function start(target: FastForwardTarget, confirmOwner?: string) {
    setMessage(null);
    setSteps([]);
    stopping.current = false;
    if (!alreadyRunning) {
      const started = await startFastForward({
        careerId,
        target,
        ...(confirmOwner === undefined ? {} : { confirmOwner }),
      });
      if (!started.ok) {
        setNeedsConfirmation(started.error === 'confirm_owner');
        setMessage(started.message ?? 'Não deu para começar.');
        return;
      }
    }
    setNeedsConfirmation(false);
    await loop();
  }

  function stop() {
    stopping.current = true;
    setState('stopping');
  }

  return { state, steps, message, needsConfirmation, start, stop };
}
