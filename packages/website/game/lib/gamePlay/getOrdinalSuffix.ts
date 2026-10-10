/**
 * Ordinal suffix for a down number ("1st", "2nd", ...).
 *
 * Ported verbatim from `lib/gamePlay.tsx`.
 */
export function getOrdinalSuffix(n: number): string {
  const suffixes: string[] = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0] ?? 'th';
}
