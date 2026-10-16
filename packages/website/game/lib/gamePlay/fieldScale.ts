/** The drawn field, end line to end line: the 100 yards and a 10-yard end zone at each end. */
const FIELD_LENGTH = 120;
const END_ZONE = 10;

/** Where a yard line as drawn (0 the left goal line, 100 the right) falls across the field, 0 to 1. */
export function fieldFraction(visualYardLine: number): number {
  return (visualYardLine + END_ZONE) / FIELD_LENGTH;
}

export function fieldPercent(visualYardLine: number): string {
  return `${fieldFraction(visualYardLine) * 100}%`;
}
