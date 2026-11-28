'use client';

import type { PlayoffRound } from '@endzone/shared/types/season';
import { PLAYOFF_ROUNDS } from '@endzone/shared/utils/playoffWeeks';
import { useState } from 'react';

import type { ScenarioPickerProps } from './types';

import { roundLabel } from '@admin/lib/scenarioLabels';

type RoundKind = 'alive' | 'eliminated';

const ROUND_CHOICES: { kind: RoundKind; label: string }[] = [
  { kind: 'alive', label: 'Vivo em' },
  { kind: 'eliminated', label: 'Eliminado em' },
];

const PLAIN_CHOICES = [
  { kind: 'champion', label: 'Campeão' },
  { kind: 'fired', label: 'Demitido' },
] as const;

export function ScenarioPicker({ target, onChange }: ScenarioPickerProps) {
  const scenario = target.kind === 'scenario' ? target.scenario : null;
  const [rounds, setRounds] = useState<Record<RoundKind, PlayoffRound>>({
    alive: 'wild_card',
    eliminated: 'wild_card',
  });

  function pickRound(kind: RoundKind, round: PlayoffRound) {
    setRounds((current) => ({ ...current, [kind]: round }));
    onChange({ kind: 'scenario', scenario: { kind, round } });
  }

  return (
    <div className="flex flex-col gap-3 md:border-l md:border-admin-line md:pl-8">
      <p className="mb-0.5 text-sm font-semibold text-admin-soft">Cenário</p>
      {ROUND_CHOICES.map(({ kind, label }) => (
        <div key={kind} className="flex flex-wrap items-center gap-2.5 text-sm">
          <label className="flex items-center gap-2.5">
            <input
              type="radio"
              name="target"
              checked={scenario?.kind === kind}
              onChange={() => pickRound(kind, rounds[kind])}
            />
            {label}
          </label>
          <select
            aria-label={`Rodada de ${label}`}
            value={rounds[kind]}
            onChange={(event) => pickRound(kind, event.target.value as PlayoffRound)}
            className="w-52 rounded-md border border-admin-field bg-[#241414] px-2 py-1"
          >
            {PLAYOFF_ROUNDS.map((round) => (
              <option key={round} value={round}>
                {roundLabel(round)}
              </option>
            ))}
          </select>
        </div>
      ))}
      {PLAIN_CHOICES.map(({ kind, label }) => (
        <label key={kind} className="flex items-center gap-2.5 text-sm">
          <input
            type="radio"
            name="target"
            checked={scenario?.kind === kind}
            onChange={() => onChange({ kind: 'scenario', scenario: { kind } })}
          />
          {label}
        </label>
      ))}
      <p className="mt-1 text-[13px] leading-normal text-admin-muted">
        O time joga os próprios jogos pelo motor; só o resultado é escolhido. Os outros jogos da
        liga seguem normais.
      </p>
    </div>
  );
}
