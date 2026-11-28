// The stored week of a regular season starts at 1 and the first week's news is hidden until it
// closes, so a move made then is Offseason news; a finished season holds its week as it is.
export function weekOfMove(clock: { status: string; currentWeek: number | null }): number {
  const week = clock.currentWeek ?? 0;
  if (clock.status === 'regular' && week <= 1) return 0;
  return week;
}
