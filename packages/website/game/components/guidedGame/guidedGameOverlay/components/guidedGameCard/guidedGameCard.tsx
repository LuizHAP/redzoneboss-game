import * as React from 'react';

import type { GuidedGameCardProps } from '../../types';

import { cn } from '@game/lib/utils';

const BUTTON = 'min-h-11 rounded-md px-4 text-sm font-semibold';
const SECONDARY = cn(BUTTON, 'border border-broadcast-line bg-transparent text-broadcast-ink');

/** The step's card: its place in the trail, its title and text, and the way on. */
export function GuidedGameCard({
  step,
  stepNumber,
  stepsTotal,
  onNext,
  onBack,
  onSkip,
  placement,
  cardRef,
}: GuidedGameCardProps) {
  const primaryRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const textId = React.useId();
  const last = stepNumber === stepsTotal;

  React.useEffect(() => {
    primaryRef.current?.focus();
  }, [stepNumber]);

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={textId}
      data-side={placement.side}
      className="fixed rounded-lg border border-broadcast-line bg-broadcast-surface p-4 text-broadcast-ink shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      style={{ top: placement.top, left: placement.left, width: placement.width }}
    >
      {placement.arrowLeft !== null && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute h-3 w-3 rotate-45 border-broadcast-line bg-broadcast-surface',
            placement.side === 'above'
              ? '-bottom-[7px] border-b border-r'
              : '-top-[7px] border-l border-t'
          )}
          style={{ left: placement.arrowLeft - 6 }}
        />
      )}
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display text-xs font-semibold uppercase tracking-[1px] text-broadcast-live">
          {stepNumber} de {stepsTotal}
        </span>
        <span className="inline-flex gap-1" aria-hidden="true">
          {Array.from({ length: stepsTotal }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-1.5 rounded-[3px]',
                index + 1 === stepNumber ? 'w-4 bg-broadcast-live' : 'w-1.5 bg-broadcast-line'
              )}
            />
          ))}
        </span>
      </div>
      <h2
        id={titleId}
        className="mb-1.5 font-display text-xl font-semibold uppercase tracking-[0.3px]"
      >
        {step.title}
      </h2>
      <p id={textId} className="mb-3.5 text-sm leading-[1.45] text-broadcast-muted">
        {step.text}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onSkip} className={SECONDARY}>
          Pular
        </button>
        <span className="flex-1" />
        {stepNumber > 1 && (
          <button type="button" onClick={onBack} className={SECONDARY}>
            Voltar
          </button>
        )}
        <button
          ref={primaryRef}
          type="button"
          onClick={onNext}
          className={cn(BUTTON, 'min-w-24 bg-broadcast-live text-white hover:bg-[#b91c1c]')}
        >
          {last ? 'Jogar' : 'Próximo'}
        </button>
      </div>
    </div>
  );
}
