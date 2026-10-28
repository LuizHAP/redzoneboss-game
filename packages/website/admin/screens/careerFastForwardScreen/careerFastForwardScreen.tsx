'use client';

import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';
import Link from 'next/link';
import { useState } from 'react';

import { TargetPicker } from './components/targetPicker/targetPicker';
import type { CareerFastForwardScreenProps } from './types';
import { useFastForwardRun } from './useFastForwardRun';

import { StateChip } from '@admin/components/stateChip/stateChip';
import { ADMIN_PATHS } from '@admin/lib/adminPaths';
import { positionLabel, teamWeekLabel } from '@admin/lib/careerLabels';

export function CareerFastForwardScreen({
  career,
  runningHere,
  teamNames,
}: CareerFastForwardScreenProps) {
  const [target, setTarget] = useState<FastForwardTarget>({ kind: 'superBowl' });
  const [confirmOwner, setConfirmOwner] = useState('');
  const run = useFastForwardRun(career.careerId, runningHere);
  const busy = run.state === 'running' || run.state === 'stopping';
  const heldElsewhere = career.held && !runningHere && run.state === 'idle';
  const current = run.steps.at(-1)?.position ?? career.position;

  return (
    <main className="mx-auto flex max-w-[960px] flex-col gap-7 px-4 py-8 md:px-8">
      <div className="flex flex-col gap-1.5">
        <Link href={ADMIN_PATHS.careers} className="text-sm text-admin-muted hover:text-white">
          ← Carreiras
        </Link>
        <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
          {career.teamName}
        </h1>
        <p className="flex flex-wrap items-center gap-2.5 text-[15px] text-admin-muted">
          {career.ownerUsername}
          {career.ownerIsAdmin && <StateChip tone="info">Admin</StateChip>}
          <span>· {positionLabel(current)}</span>
        </p>
      </div>

      <section
        aria-label="Avançar"
        className="flex flex-col gap-5 rounded-xl border border-admin-line bg-admin-surface p-[22px]"
      >
        {heldElsewhere && (
          <p role="status" className="text-sm text-[#fcd34d]">
            Outro admin está avançando esta carreira agora.
          </p>
        )}
        <TargetPicker
          target={target}
          lastWeek={career.position.totalWeeks - 1}
          disabled={busy || heldElsewhere}
          onChange={setTarget}
        />
        {run.needsConfirmation && (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-[#fcd34d]">
              Esta carreira é de {career.ownerUsername}, que não é admin. Digite o nome de usuário
              para confirmar.
            </span>
            <input
              aria-label="Nome de usuário do dono"
              value={confirmOwner}
              onChange={(event) => setConfirmOwner(event.target.value)}
              className="max-w-xs rounded-md border border-admin-field bg-[#241414] px-2 py-1"
            />
          </label>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy || heldElsewhere}
            onClick={() => void run.start(target, run.needsConfirmation ? confirmOwner : undefined)}
            className="rounded-lg bg-site-red px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {runningHere && run.state === 'idle' ? 'Continuar o avanço' : 'Avançar'}
          </button>
          {busy && (
            <button
              type="button"
              disabled={run.state === 'stopping'}
              onClick={run.stop}
              className="rounded-lg border border-admin-field px-4 py-2 text-sm disabled:opacity-60"
            >
              {run.state === 'stopping' ? 'Parando depois desta semana…' : 'Parar'}
            </button>
          )}
          {run.state === 'done' && <StateChip tone="good">Chegou ao alvo</StateChip>}
          {run.state === 'cancelled' && <StateChip tone="neutral">Parado</StateChip>}
        </div>
        {run.message !== null && !run.needsConfirmation && (
          <p role="alert" className="text-sm text-[#fca5a5]">
            {run.message}
          </p>
        )}
        {run.message !== null && run.needsConfirmation && (
          <p className="text-sm text-admin-muted">{run.message}</p>
        )}
      </section>

      {run.steps.length > 0 && (
        <section aria-label="Semanas avançadas" className="flex flex-col gap-2">
          <ol className="divide-y divide-admin-line overflow-hidden rounded-xl border border-admin-line bg-admin-surface">
            {run.steps.map((step, index) => (
              <li
                key={index}
                className="flex flex-wrap justify-between gap-2 px-[22px] py-3 text-sm"
              >
                <span>
                  {step.closed.kind === 'offseason'
                    ? `Offseason → ${step.position.year}`
                    : `Semana ${step.closed.week} · ${teamWeekLabel(step.closed.team, teamNames)}`}
                </span>
                <span className="text-admin-muted">{(step.ms / 1000).toFixed(1)} s</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
