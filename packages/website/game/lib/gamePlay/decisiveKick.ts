import type { DecisiveKick, LiveFollowUpPlay, LivePlay, Score } from './types';

/** Where the server's game stood after a live play and its follow-ups. */
export interface PlayAftermath {
  quarter: number;
  homeScore: number;
  awayScore: number;
  time: string;
  isFinal: boolean;
}

/**
 * A field goal that ties the game or takes the lead, good or not, in the fourth quarter's last two
 * minutes or in overtime. The play's clock is the one before the snap.
 */
export function decisiveKickOf(
  play: LivePlay,
  scoreAfter: Score,
  followUps: LiveFollowUpPlay[],
  after: PlayAftermath
): DecisiveKick | null {
  if (play.playType !== 'field_goal') return null;
  const [minutes = 0, seconds = 0] = play.time.split(':').map(Number);
  const late = play.quarter >= 5 || (play.quarter === 4 && minutes * 60 + seconds <= 120);
  const before = { ...scoreAfter };
  if (play.scoringTeam !== undefined) before[play.scoringTeam] -= play.points;
  const leadBefore =
    play.offense === 'home' ? before.home - before.away : before.away - before.home;
  if (!late || leadBefore < -3 || leadBefore > 0) return null;

  return after.isFinal && followUps.length === 0 ? { endedGameAt: after.time } : {};
}
