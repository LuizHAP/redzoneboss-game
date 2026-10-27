/** The period a play-by-play line names: Q1 to Q4, then OT. */
export function periodLabel(quarter: number): string {
  return quarter > 4 ? 'OT' : `Q${quarter}`;
}
