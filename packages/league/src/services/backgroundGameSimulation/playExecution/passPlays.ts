/**
 * Pass play execution logic - extracted from PlayExecutionService
 */

import type { PlayResult, BackgroundGameWorker } from '../types';

export function executePassPlay(state: BackgroundGameWorker): PlayResult {
  const teamAbbr =
    state.possession === 'home'
      ? (state.homeTeamAbbreviation ?? 'Home')
      : (state.awayTeamAbbreviation ?? 'Away');
  const defenseAbbr =
    state.possession === 'home'
      ? (state.awayTeamAbbreviation ?? 'Away')
      : (state.homeTeamAbbreviation ?? 'Home');

  const r = Math.random();
  let y = 0,
    res = '',
    pts = 0,
    desc = '';
  const pid = state.homeQB,
    rid = state.homeWRs?.[0];
  const yl = state.yardLine;

  if (r < 0.025) {
    res = 'interception';
    desc = `${defenseAbbr} intercepts!`;
  } else if (r < 0.385) {
    res = 'incomplete';
    desc = `${teamAbbr} incomplete.`;
  } else if (r < 0.415) {
    y = -(Math.floor(Math.random() * 6) + 2);
    res = 'sack';
    desc = `${teamAbbr} sacked for ${Math.abs(y)}!`;
  } else if (r < 0.875) {
    y = Math.floor(Math.random() * 10) + 4;
    if (yl >= 80) y = Math.max(1, Math.floor(y * 0.9));
    res = 'complete';
    desc = `${teamAbbr} complete for ${y} yards.`;
    if (yl + y >= 100) {
      y = 100 - yl;
      res = 'touchdown';
      pts = 6;
      desc = `${teamAbbr} ${y} yd TD!`;
    }
  } else if (r < 0.97) {
    y = Math.floor(Math.random() * 13) + 14;
    if (yl >= 80) y = Math.max(1, Math.floor(y * 0.8));
    res = 'complete';
    desc = `${teamAbbr} connects for ${y} yards.`;
    if (yl + y >= 100) {
      y = 100 - yl;
      res = 'touchdown';
      pts = 6;
      desc = `${teamAbbr} ${y} yd TD!`;
    }
  } else {
    y = Math.floor(Math.random() * 17) + 29;
    if (yl >= 80) y = Math.max(1, Math.floor(y * 0.7));
    res = 'complete';
    desc = `${teamAbbr} deep for ${y} yards!`;
    if (yl + y >= 100) {
      y = 100 - yl;
      res = 'touchdown';
      pts = 6;
      desc = `${teamAbbr} ${y} yd TD!`;
    }
  }

  const result: PlayResult = {
    yards: y,
    result: res,
    points: pts,
    description: desc,
    timeElapsed: Math.floor(Math.random() * 20) + 15,
  };
  if (pid !== undefined) result.playerId = pid;
  if (rid !== undefined) result.receiverId = rid;
  return result;
}
