import type { StrengthBarProps, StrengthSide } from './types';

function edgeLabel(left: StrengthSide, right: StrengthSide): string {
  if (left.value === right.value) return 'OVR edge: Even';
  const stronger = left.value > right.value ? left : right;
  return `OVR edge: ${stronger.team.abbreviation} +${Math.abs(left.value - right.value)}`;
}

// Starters rate between 50 and 100, so each half of the bar starts at 50 to show the gap.
function halfWidth(value: number): string {
  return `${(Math.min(Math.max((value - 50) / 50, 0), 1) * 50).toFixed(1)}%`;
}

export function StrengthBar({ left, right }: StrengthBarProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-xl font-bold">{left.value}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Starters OVR
        </span>
        <span className="font-display text-xl font-bold">{right.value}</span>
      </div>
      <div className="relative h-1.5 rounded-full bg-muted" aria-hidden="true">
        <div
          className="absolute inset-y-0 right-1/2 mr-px rounded-l-full"
          style={{ width: halfWidth(left.value), backgroundColor: left.team.secondaryColor }}
        />
        <div
          className="absolute inset-y-0 left-1/2 ml-px rounded-r-full"
          style={{ width: halfWidth(right.value), backgroundColor: right.team.secondaryColor }}
        />
      </div>
      <p className="text-center text-xs text-muted-foreground">{edgeLabel(left, right)}</p>
    </div>
  );
}
