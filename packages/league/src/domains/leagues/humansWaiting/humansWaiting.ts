import type { ClubFinish, HumansWaiting, WaitingSeason, WaitingSeat } from './types';

export function isOutOfPlayoffs(
  seasonStatus: string,
  seed: number | null,
  finish: string | null
): boolean {
  if (seasonStatus !== 'playoffs') return false;
  return seed === null || (finish !== null && finish !== 'champion');
}

export function humansWaiting(
  seats: WaitingSeat[],
  season: WaitingSeason,
  finishes: Record<string, ClubFinish>
): HumansWaiting {
  const waiting = seats.filter((seat) => {
    if (seat.teamId === null) return false;
    if (seat.readyWeek === season.currentWeek) return false;
    const finish = finishes[seat.teamId];
    return !isOutOfPlayoffs(
      season.status,
      finish?.playoffSeed ?? null,
      finish?.playoffFinish ?? null
    );
  });
  return { seatCount: seats.length, waiting };
}
