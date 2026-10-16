import { fieldPercent } from '@game/lib/gamePlay/fieldScale';

export interface FieldLineProps {
  /** A yard line as drawn, 0 the left goal line */
  position: number;
  color: string;
  testId: string;
}

/** A line across the field: the line of scrimmage or the first down. */
export function FieldLine({ position, color, testId }: FieldLineProps) {
  return (
    <div
      data-testid={testId}
      className="absolute inset-y-0 w-[3px] -translate-x-1/2 transition-[left] duration-500 motion-reduce:transition-none"
      style={{ left: fieldPercent(position), backgroundColor: color }}
    />
  );
}
