import type { CoachChoice } from '@endzone/league/services/teamAggressiveness/types';

import type { AggressivenessControlProps } from './types';

import { LEVEL_LABELS } from '@game/lib/aggressiveness/levelLabels';
import { cn } from '@game/lib/utils';

const CHOICES: CoachChoice[] = ['auto', 'conservative', 'balanced', 'aggressive'];

export function AggressivenessControl({
  aggressiveness,
  userSide,
  onChange,
  pendingChoice,
  error,
  canChange,
}: AggressivenessControlProps) {
  if (userSide === null) return null;
  const own = aggressiveness?.[userSide];
  const inForce: CoachChoice = own?.fixed === true ? own.level : 'auto';
  const picked = pendingChoice ?? inForce;

  return (
    <div data-testid="aggressiveness-control" className="flex flex-col gap-2">
      <span
        id="aggressiveness-label"
        className="text-xs font-semibold uppercase tracking-wide text-broadcast-muted"
      >
        Agressividade
      </span>
      <div
        role="radiogroup"
        aria-labelledby="aggressiveness-label"
        className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-4"
      >
        {CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={picked === choice}
            data-pending={pendingChoice === choice}
            disabled={!canChange}
            onClick={() => onChange(choice)}
            className={cn(
              'min-h-11 rounded-lg border px-3 text-sm font-semibold transition-colors disabled:opacity-50',
              picked === choice
                ? 'border-broadcast-live bg-broadcast-live text-white'
                : 'border-broadcast-line bg-broadcast-raised text-broadcast-ink',
              pendingChoice === choice && 'animate-pulse'
            )}
          >
            {LEVEL_LABELS[choice]}
          </button>
        ))}
      </div>
      {own !== undefined && (
        <p data-testid="aggressiveness-current" className="text-sm text-broadcast-ink">
          Agora: {LEVEL_LABELS[own.level]}
        </p>
      )}
      {!canChange && (
        <p className="text-xs text-broadcast-muted">Disponível depois do pontapé inicial</p>
      )}
      {error !== null && (
        <p role="alert" className="text-xs text-broadcast-loss">
          {error}
        </p>
      )}
    </div>
  );
}
