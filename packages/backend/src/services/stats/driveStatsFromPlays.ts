import type { Play } from '@endzone/database/schema/schema';

import { isMadeFieldGoalResult, isPassPlayType, isRunPlayType } from './statsCalculators';

export interface DriveStats {
  firstDowns: number;
  thirdDownAttempts: number;
  thirdDownConversions: number;
  timeOfPossessionSeconds: number;
  possessions: number;
}

const NOT_SCRIMMAGE = new Set(['kickoff', 'extra_point', 'two_point_conversion']);

function emptyDriveStats(): DriveStats {
  return {
    firstDowns: 0,
    thirdDownAttempts: 0,
    thirdDownConversions: 0,
    timeOfPossessionSeconds: 0,
    possessions: 0,
  };
}

function clockSeconds(time: string): number {
  const [minutes, seconds] = time.split(':').map(Number);
  return (minutes ?? 0) * 60 + (seconds ?? 0);
}

// A quarter runs out at 0:00, but overtime can end on a snap whose runoff isn't saved: it counts 0.
function clockRun(play: Play, next: Play | undefined): number {
  const start = clockSeconds(play.time);
  if (!next) return play.quarter > 4 ? 0 : start;
  if (next.quarter !== play.quarter) return start;
  return Math.max(0, start - clockSeconds(next.time));
}

function handsTheBallOver(play: Play): boolean {
  if (play.playType === 'kickoff' || play.playType === 'punt') return true;
  if (play.playType === 'field_goal') return !isMadeFieldGoalResult(play.result);
  if (NOT_SCRIMMAGE.has(play.playType) || play.isScoring || play.result === 'penalty') return false;
  if (play.result === 'interception' || play.result === 'fumble') return true;
  return play.down === 4 && play.yardsGained < play.distance;
}

/**
 * First downs, third downs, time of possession and possessions from the saved plays, counted the
 * way the game counts them on each snap (trackTeamStats and recordPossession), so the box score
 * keeps the game's rules. Each row holds the down, distance, team with the ball and clock from
 * before its snap, so a play's time of possession is the clock that ran until the next row.
 */
export function driveStatsFromPlays(
  allPlays: Play[],
  homeTeamId: string,
  awayTeamId: string
): { home: DriveStats; away: DriveStats } {
  const home = emptyDriveStats();
  const away = emptyDriveStats();
  const ordered = [...allPlays].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));

  ordered.forEach((play, index) => {
    const offense = play.teamId === homeTeamId ? home : play.teamId === awayTeamId ? away : null;
    if (!offense) return;
    const defense = offense === home ? away : home;

    if (handsTheBallOver(play)) defense.possessions++;
    if (NOT_SCRIMMAGE.has(play.playType) || play.result === 'penalty') return;

    if (isRunPlayType(play.playType) || isPassPlayType(play.playType)) {
      const gained = play.result !== 'fumble' && play.yardsGained >= play.distance;
      if (gained) offense.firstDowns++;
      if (play.down === 3) {
        offense.thirdDownAttempts++;
        if (gained) offense.thirdDownConversions++;
      }
    }

    offense.timeOfPossessionSeconds += clockRun(play, ordered[index + 1]);
  });

  return { home, away };
}
