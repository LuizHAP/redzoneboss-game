import type { PlayPath } from '@endzone/shared/types/playPath';

import type { RoutineReplay, TeamSide, WordPart } from './replayTypes';
import type { LiveFollowUpPlay, LivePlay } from './types';

/** The design writes a loss with a true minus */
const MINUS = '−';
/** Nothing moved, and the design writes no badge for them */
const STILL_PLAYS = new Set(['kneel', 'spike']);

const other = (team: TeamSide): TeamSide => (team === 'home' ? 'away' : 'home');

function yardsLabel(yards: number): string {
  const sign = yards < 0 ? MINUS : '+';
  return `${sign}${Math.abs(yards)} ${Math.abs(yards) === 1 ? 'YARD' : 'YARDS'}`;
}

/**
 * A kick and what came after it, in the kicking team's yard lines: in the end zone and not run back,
 * a touchback; run back, the returner's yards; else whose ball it is, and where.
 */
function kickBadge(
  path: PlayPath | null | undefined,
  kicker: TeamSide,
  spot: boolean
): RoutineReplay {
  const [kick, run] = path?.segments ?? [];
  const receiver = other(kicker);
  if (!kick || (!run && kick.to >= 100)) return { badge: ['TOUCHBACK'], team: null };
  if (!run) {
    return {
      badge: [{ team: receiver }, ` BALL · OWN ${Math.round(100 - kick.to)}`],
      team: receiver,
    };
  }
  const own = spot ? ` · OWN ${Math.round(100 - run.to)}` : '';
  return {
    badge: [{ team: receiver }, ` RET ${Math.round(run.from - run.to)}${own}`],
    team: receiver,
  };
}

/** The design's small badge for a snap with no highlight; none for a kneel or a spike. */
export function routineBadgeOfPlay(play: LivePlay): RoutineReplay | null {
  if (STILL_PLAYS.has(play.playType)) return null;
  const offense = play.offense;
  if (play.playType === 'punt') return kickBadge(play.path, offense, false);
  if (play.isSack) {
    const parts: WordPart[] = [
      'SACK · ',
      { team: offense },
      ` ${MINUS}${Math.abs(play.yardsGained)}`,
    ];
    return { badge: parts, team: other(offense) };
  }
  if (play.result === 'incomplete') return { badge: ['INCOMPLETE'], team: null };
  const gain = play.yardsGained;
  const label =
    gain === 0 ? 'NO GAIN' : play.isFirstDown ? `+${gain} · FIRST DOWN` : yardsLabel(gain);
  return { badge: [{ team: offense }, ` ${label}`], team: offense };
}

/** The design's small badge for a try or a kickoff with no highlight. */
export function routineBadgeOfFollowUp(followUp: LiveFollowUpPlay): RoutineReplay | null {
  const team = followUp.team;
  if (followUp.playType === 'kickoff') return kickBadge(followUp.path, team, true);
  if (followUp.playType === 'two_point_conversion') {
    return { badge: ['2-PT NO GOOD'], team: null };
  }
  if (followUp.playType !== 'extra_point') return null;
  if (followUp.result === 'extra_point_good') {
    return { badge: ['XP GOOD'], team, posts: 'good' };
  }
  if (followUp.result === 'extra_point_blocked') {
    return { badge: ['XP BLOCKED'], team: null, posts: 'blocked' };
  }
  const side = followUp.path?.segments[0]?.side;
  const wide = side === 'left' || side === 'right' ? ` · WIDE ${side.toUpperCase()}` : '';
  return { badge: [`XP NO GOOD${wide}`], team: null, posts: 'wide' };
}
