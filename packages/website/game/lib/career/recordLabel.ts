/** W-L-T, ties always shown: the app's `formatRecord` drops a zero tie. */
export function recordLabel(record: { wins: number; losses: number; ties: number }): string {
  return `${record.wins}-${record.losses}-${record.ties}`;
}
