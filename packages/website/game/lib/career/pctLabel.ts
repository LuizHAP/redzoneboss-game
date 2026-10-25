/** PCT as the NFL prints it: three decimals without the leading zero, a perfect record 1.000. */
export function pctLabel(winPercentage: number): string {
  return winPercentage.toFixed(3).replace(/^0/, '');
}
