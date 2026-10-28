'use client';

import type { FastForwardTarget } from '@endzone/league/services/fastForward/types';

import type { TargetPickerProps } from './types';

import { targetLabel } from '@admin/lib/careerLabels';

const FIXED: FastForwardTarget[] = [
  { kind: 'regularSeasonEnd' },
  { kind: 'superBowl' },
  { kind: 'nextSeason' },
];

export function TargetPicker({ target, lastWeek, disabled, onChange }: TargetPickerProps) {
  const week = target.kind === 'week' ? target.week : 1;
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold text-admin-soft">Parar em</legend>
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
    </fieldset>
  );
}
