import type { SimulationEvent } from '@endzone/shared/types/simulation';

/** The current drive: the snaps the team with the ball has run since it got it. */
export interface Drive {
  plays: number;
  yards: number;
  /** Game time from the drive's first snap to now */
  seconds: number;
}

const QUARTER_SECONDS = 900;
/** They end a drive, so a drive's count leaves them out */
const KICKS = new Set(['punt', 'field_goal']);

const gameSeconds = (quarter: number, secondsLeft: number) =>
  (quarter - 1) * QUARTER_SECONDS + QUARTER_SECONDS - secondsLeft;

function clockOf(time: string): number {
  const [minutes = 0, seconds = 0] = (/(\d{1,2}):(\d{2})/.exec(time) ?? []).slice(1).map(Number);
  return minutes * 60 + seconds;
}

/**
 * The drive of the team with the ball, read back from the newest play: its snaps until a play
 * of the other team, a kickoff or a try. A new possession starts at nothing.
 */
export function currentDrive(
  events: SimulationEvent[],
  offenseTeamId: string | null,
  now: { quarter: number; secondsLeft: number }
): Drive {
  const snaps: SimulationEvent[] = [];
  for (let i = events.length - 1; i >= 0; i--) {
    const { details } = events[i]!;
    const isSnap = typeof details.down === 'number' && details.down > 0;
    if (!isSnap || details.offenseTeamId !== offenseTeamId) break;
    snaps.unshift(events[i]!);
  }
  const first = snaps[0];
  if (offenseTeamId === null || first === undefined) return { plays: 0, yards: 0, seconds: 0 };

  const counted = snaps.filter(({ details }) => !KICKS.has(String(details.playType)));
  const yards = counted.reduce(
    (total, { details }) =>
      total + (typeof details.yardsGained === 'number' ? details.yardsGained : 0),
    0
  );
  const started = gameSeconds(first.quarter, clockOf(first.time));
  const seconds = Math.max(0, gameSeconds(now.quarter, now.secondsLeft) - started);
  return { plays: counted.length, yards, seconds };
}

/** Where the log ends: its newest play's quarter and clock. */
export function lastPlayClock(
  events: SimulationEvent[]
): { quarter: number; secondsLeft: number } | null {
  const last = events.at(-1);
  return last ? { quarter: last.quarter, secondsLeft: clockOf(last.time) } : null;
}
