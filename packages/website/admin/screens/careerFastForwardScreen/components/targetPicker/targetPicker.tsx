'use client';

import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';

import type { TargetPickerProps } from './types';
import { ScenarioPicker } from '../scenarioPicker/scenarioPicker';

import { targetLabel } from '@admin/lib/careerLabels';

const FIXED: FastForwardTarget[] = [
  { kind: 'regularSeasonEnd' },
  { kind: 'superBowl' },
  { kind: 'nextSeason' },
];

export function TargetPicker({
  target,
  lastWeek,
  disabled,
  scenariosAllowed,
  onChange,
}: TargetPickerProps) {
  const week = target.kind === 'week' ? target.week : 1;
  const calendar = (
    <div className="flex flex-col gap-3">
      <label className="flex flex-wrap items-center gap-2.5 text-sm">
        <input
          type="radio"
          name="target"
          checked={target.kind === 'week'}
          onChange={() => onChange({ kind: 'week', week })}
        />
        Até fechar a semana
        <input
          type="number"
          aria-label="Semana"
          min={1}
          max={lastWeek}
          value={week}
          onChange={(event) => onChange({ kind: 'week', week: Number(event.target.value) })}
          className="w-20 rounded-md border border-admin-field bg-[#241414] px-2 py-1"
        />
        <span className="text-admin-muted">da temporada regular</span>
      </label>
      {FIXED.map((fixed) => (
        <label key={fixed.kind} className="flex items-center gap-2.5 text-sm">
          <input
            type="radio"
            name="target"
            checked={target.kind === fixed.kind}
            onChange={() => onChange(fixed)}
          />
          {targetLabel(fixed)}
        </label>
      ))}
    </div>
  );
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold text-admin-soft">Parar em</legend>
      {scenariosAllowed ? (
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="mb-0.5 text-sm font-semibold text-admin-soft">Calendário</p>
            {calendar}
          </div>
          <ScenarioPicker target={target} onChange={onChange} />
        </div>
      ) : (
        <>
          {calendar}
          <p
            role="note"
            className="border-t border-admin-line pt-3.5 text-[13px] leading-normal text-admin-muted"
          >
            Cenários (vivo, eliminado, campeão, demitido) só existem em carreiras de teste, de
            contas admin. Esta carreira é de um jogador.
          </p>
        </>
      )}
    </fieldset>
  );
}
