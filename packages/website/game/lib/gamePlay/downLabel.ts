import { getOrdinalSuffix } from './getOrdinalSuffix';

/** "1ST & 10", or "3RD & GOAL" when the first down is the goal line. */
export function downLabel(down: number, distance: number, firstDownMarker: number): string {
  const toGo = firstDownMarker >= 100 ? 'GOAL' : String(distance);
  return `${down}${getOrdinalSuffix(down).toUpperCase()} & ${toGo}`;
}
