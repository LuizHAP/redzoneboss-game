import type { PressAnswerListProps } from './types';

import { PressTonePill } from '@game/components/hq/pressBlock/components/pressTonePill/pressTonePill';

export function PressAnswerList({ answers, disabled, onAnswer }: PressAnswerListProps) {
  return (
    <ul>
      {answers.map(({ tone, text }) => (
        <li key={tone} className="border-t">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAnswer(tone)}
            className="grid w-full grid-cols-1 items-baseline gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-3"
          >
            <PressTonePill tone={tone} />
            <span className="text-sm leading-snug">{text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
