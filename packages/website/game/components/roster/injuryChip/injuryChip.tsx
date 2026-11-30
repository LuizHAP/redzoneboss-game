import type { InjuryChipProps } from './types';

export function InjuryChip({ injury }: InjuryChipProps) {
  const weeks = `${injury.weeksLeft} ${injury.weeksLeft === 1 ? 'wk' : 'wks'}`;
  const label = injury.seasonEnding
    ? 'Out for the season'
    : `Out for ${injury.weeksLeft} ${injury.weeksLeft === 1 ? 'week' : 'weeks'}`;
  return (
    <span
      aria-label={label}
      className="inline-block whitespace-nowrap rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-400"
    >
      {`Out · ${injury.seasonEnding ? 'season' : weeks}`}
    </span>
  );
}
