/**
 * Run play execution logic - extracted from PlayExecutionService
 */

import type { PlayResult, BackgroundGameWorker } from '../types';

export function executeRunPlay(state: BackgroundGameWorker): PlayResult {
  const teamAbbr =
    state.possession === 'home'
      ? (state.homeTeamAbbreviation ?? 'Home')
      : (state.awayTeamAbbreviation ?? 'Away');

  const r = Math.random();
  let y = 0,
    res = '',
    pts = 0,
    desc = '';
  const pid = state.homeRBs?.[0];
  const yl = state.yardLine;

  if (r < 0.015) {
    res = 'fumble';
    desc = `${teamAbbr} fumble recovered by defense!`;
  } else if (r < 0.095) {
    y = -(Math.floor(Math.random() * 3) + 1);
    res = 'run';
    desc = `${teamAbbr} tackled for ${Math.abs(y)} loss.`;
  } else if (r < 0.955) {
    y = Math.floor(Math.random() * 7) + 2;
    if (yl >= 80) y = Math.max(1, Math.floor(y * 0.85));
    res = 'run';
    desc = `${teamAbbr} runs for ${y} yards.`;
    if (yl + y >= 100) {
      y = 100 - yl;
      res = 'touchdown';
      pts = 6;
      desc = `${teamAbbr} ${y} yd TD!`;
    }
  } else {
    y = Math.floor(Math.random() * 16) + 10;
    if (yl >= 80) y = Math.max(1, Math.floor(y * 0.75));
    res = 'run';
    desc = `${teamAbbr} breaks free for ${y} yards!`;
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
  return result;
}
