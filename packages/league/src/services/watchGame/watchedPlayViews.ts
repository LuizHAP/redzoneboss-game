import type { DecidedPlay, NewPlay } from '@endzone/database/schema/schema';
import { formatSeconds } from '@endzone/engine/utils/timeFormatter';
import type { PlayHighlight } from '@endzone/shared/utils/playHighlight';

import { scoringPlayOf } from './scoringPlay';
import { extraPointPathOf, playPathOf, twoPointPathOf } from '../backgroundGameSimulation/playPath';
import type {
  FollowUpPlayView,
  LiveGameRead,
  LiveGameStateView,
  LivePlayView,
} from '../backgroundGameSimulation/types';

type Side = 'home' | 'away';
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home');
const SCRIMMAGE = new Set(['run', 'pass', 'screen', 'draw', 'play_action', 'qb_sneak']);
const playOf = (decided: DecidedPlay) => decided.row as NewPlay;

// Every row of a snap carries the score the whole snap left, so a play's points come from what it
// was, not from the score.
function scoreOf(play: NewPlay, offense: Side): { points: number; scoringTeam?: Side } {
  const scored = scoringPlayOf(play);
  if (scored === null) return { points: 0 };
  return { points: scored.points, scoringTeam: scored.byDefense ? other(offense) : offense };
}

function pathOf(play: NewPlay, points: number) {
  if (play.playType === 'extra_point') {
    if (play.result === 'extra_point_blocked') return extraPointPathOf({ blocked: true });
    return points > 0 ? extraPointPathOf() : null;
  }
  if (play.playType === 'two_point_conversion') return twoPointPathOf(points > 0);
  return playPathOf({
    playType: play.playType,
    result: play.result,
    yardLine: play.yardLine,
    yardsGained: play.yardsGained ?? 0,
    isScoring: play.isScoring === true,
  });
}

function playView(rows: DecidedPlay[], index: number, homeTeamId: string): LivePlayView {
  const play = playOf(rows[index]!);
  const offense: Side = play.teamId === homeTeamId ? 'home' : 'away';
  const score = scoreOf(play, offense);
  const following = rows[index + 1] === undefined ? undefined : playOf(rows[index + 1]!);
  // A kickoff, as the second half opens, carries the kicking team and down 1: it says nothing of
  // how the snap before it ended.
  const next = following?.playType === 'kickoff' ? undefined : following;
  return {
    quarter: play.quarter,
    time: play.time,
    down: play.down,
    distance: play.distance,
    yardLine: play.yardLine,
    offense,
    playType: play.playType,
    result: play.result,
    yardsGained: play.yardsGained ?? 0,
    description: play.description,
    // A watched game keeps no engine outcome to lay its plays out from
    sketch: null,
    injuries: [],
    ...score,
    isFirstDown:
      score.points === 0 &&
      SCRIMMAGE.has(play.playType) &&
      next?.teamId === play.teamId &&
      next.down === 1,
    isTurnover:
      play.result === 'interception' ||
      play.result === 'fumble' ||
      (score.points === 0 &&
        SCRIMMAGE.has(play.playType) &&
        play.down === 4 &&
        next !== undefined &&
        next.teamId !== play.teamId),
    isSack: play.result === 'sack',
    highlight: (rows[index]!.highlight as PlayHighlight | null) ?? null,
    path: pathOf(play, score.points),
  };
}

/** The snap of rows `from` to `to` (exclusive): its play, then what followed it in the same snap. */
export function snapViews(rows: DecidedPlay[], from: number, to: number, homeTeamId: string) {
  const play = playView(rows, from, homeTeamId);
  const followUps = rows.slice(from + 1, to).map((_, offset): FollowUpPlayView => {
    const view = playView(rows, from + 1 + offset, homeTeamId);
    return {
      playType: view.playType,
      result: view.result,
      description: view.description,
      team: view.offense,
      points: view.points,
      ...(view.scoringTeam === undefined ? {} : { scoringTeam: view.scoringTeam }),
      highlight: view.highlight,
      quarter: view.quarter,
      path: view.path,
      sketch: null,
    };
  });
  return { play, followUps };
}

function quarterScores(rows: DecidedPlay[]) {
  const home = [0, 0, 0, 0];
  const away = [0, 0, 0, 0];
  let before = { home: 0, away: 0 };
  for (const row of rows) {
    const quarter = Math.max(1, playOf(row).quarter) - 1;
    while (home.length <= quarter) (home.push(0), away.push(0));
    home[quarter]! += row.homeScore - before.home;
    away[quarter]! += row.awayScore - before.away;
    before = { home: row.homeScore, away: row.awayScore };
  }
  return { homeByQuarter: home, awayByQuarter: away };
}

/** Where the game stands after its first `shown` rows, and the snap that comes next. */
export function gameStateAfter(rows: DecidedPlay[], shown: number, homeTeamId: string) {
  const last = rows[shown - 1];
  const next = rows[shown] ?? last;
  const situation = next === undefined ? null : playOf(next);
  const yardLine = situation?.yardLine ?? 25;
  const nextDown: LiveGameRead['nextDown'] = {
    down: situation?.down ?? 1,
    distance: situation?.distance ?? 10,
    yardLine,
    possession: situation?.teamId === homeTeamId ? 'home' : 'away',
    fieldPosition:
      yardLine === 50 ? 'Midfield' : yardLine < 50 ? `Own ${yardLine}` : `Opp ${100 - yardLine}`,
  };
  const gameState: LiveGameStateView = {
    homeScore: last?.homeScore ?? 0,
    awayScore: last?.awayScore ?? 0,
    quarter: last?.quarter ?? 1,
    timeRemaining: formatSeconds(last?.timeRemaining ?? 900),
    ...nextDown,
    isCompleted: last?.isFinal ?? false,
    // The decided rows keep no timeouts; the broadcast shows them full.
    homeTimeouts: 3,
    awayTimeouts: 3,
    ...quarterScores(rows.slice(0, shown)),
    // A decided round keeps no rosters to work a level from.
    aggressiveness: {
      home: { level: 'balanced', fixed: false },
      away: { level: 'balanced', fixed: false },
    },
  };
  return { gameState, nextDown };
}
