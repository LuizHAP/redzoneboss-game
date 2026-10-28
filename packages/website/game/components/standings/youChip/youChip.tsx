import type { YouChipProps } from './types';

export function YouChip({ label = 'You' }: YouChipProps) {
  return (
    <span className="shrink-0 rounded bg-primary px-1.5 py-px font-sans text-[11px] font-bold uppercase tracking-wider text-primary-foreground">
      {label}
    </span>
  );
}
