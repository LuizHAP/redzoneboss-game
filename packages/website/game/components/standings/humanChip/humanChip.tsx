import type { HumanChipProps } from './types';

export function HumanChip({ username }: HumanChipProps) {
  return (
    <span className="shrink-0 truncate rounded border px-1.5 py-px font-sans text-[11px] font-bold tracking-wider text-muted-foreground">
      {username}
    </span>
  );
}
