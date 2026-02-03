/**
 * Play Execution Service - Handles play-by-play execution for background games
 */

import type { PlayResult, BackgroundGameWorker } from './types';

import type { IPlayerRepository } from '@/repositories/player/IPlayerRepository';

export type PlayCall = 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff';

export class PlayExecutionService {
  constructor(_playerRepo: IPlayerRepository) {}

  executePlay(state: BackgroundGameWorker, playCall: PlayCall): PlayResult {
    const teamAbbr =
      state.possession === 'home'
        ? state.homeTeamAbbreviation || 'Home'
        : state.awayTeamAbbreviation || 'Away';
    const defenseAbbr =
      state.possession === 'home'
        ? state.awayTeamAbbreviation || 'Away'
        : state.homeTeamAbbreviation || 'Home';
    const roll = Math.random();

    switch (playCall) {
      case 'run':
        return this.execRun(state, teamAbbr);
      case 'pass':
        return this.execPass(state, teamAbbr, defenseAbbr);
      case 'punt':
        return this.execPunt(state, teamAbbr, defenseAbbr);
      case 'field_goal':
        return this.execFG(state, teamAbbr, roll);
      case 'kickoff':
        return this.execKickoff(state, teamAbbr, defenseAbbr, roll);
      default:
        return this.execDefault(state, teamAbbr);
    }
  }

  calculatePlayResult(playType: PlayCall): PlayResult {
    const yards = Math.floor(Math.random() * 10) + 1;
    return {
      yards,
      result: playType === 'kickoff' ? 'kickoff' : 'complete',
      points: 0,
      description: `${playType} play for ${yards} yards`,
      timeElapsed: Math.floor(Math.random() * 20) + 15,
    };
  }

  getPlayDescription(playResult: PlayResult): string {
    return playResult.description;
  }

  private execRun(state: BackgroundGameWorker, teamAbbr: string): PlayResult {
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

  private execPass(state: BackgroundGameWorker, teamAbbr: string, defAbbr: string): PlayResult {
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
      desc = `${defAbbr} intercepts!`;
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

  private execPunt(state: BackgroundGameWorker, teamAbbr: string, defAbbr: string): PlayResult {
    const punt = Math.floor(Math.random() * 15) + 35;
    const ret = Math.floor(Math.random() * 20) + 5;
    const newYL = Math.min(99, Math.max(1, state.yardLine + punt - ret));
    return {
      yards: newYL - state.yardLine,
      result: 'punt',
      points: 0,
      description: `${teamAbbr} punts ${punt} yds, ${defAbbr} returns ${ret}.`,
      timeElapsed: 8,
    };
  }

  private execFG(state: BackgroundGameWorker, teamAbbr: string, roll: number): PlayResult {
    const dist = 100 - state.yardLine + 17;
    let rate = 0.95;
    if (dist >= 50) rate = 0.5;
    else if (dist >= 40) rate = 0.8;
    else if (dist >= 35) rate = 0.9;
    if (roll < rate)
      return {
        yards: 0,
        result: 'field_goal',
        points: 3,
        description: `${teamAbbr} FG GOOD from ${dist}!`,
        timeElapsed: 8,
      };
    return {
      yards: 0,
      result: 'missed',
      points: 0,
      description: `${teamAbbr} FG NO GOOD from ${dist}.`,
      timeElapsed: 8,
    };
  }

  private execKickoff(
    _state: BackgroundGameWorker,
    teamAbbr: string,
    defAbbr: string,
    roll: number
  ): PlayResult {
    if (roll < 0.15)
      return {
        yards: 0,
        result: 'touchback',
        points: 0,
        description: `${teamAbbr} touchback! ${defAbbr} at 25.`,
        timeElapsed: 5,
      };
    const kick = Math.floor(Math.random() * 15) + 60;
    const ret = Math.floor(Math.random() * 40) + 10;
    const end = Math.min(99, Math.max(1, 35 + kick - ret));
    return {
      yards: end - 35,
      result: 'kickoff',
      points: 0,
      description: `${teamAbbr} kicks ${kick} yds, ${defAbbr} returns ${ret}.`,
      timeElapsed: 8,
    };
  }

  private execDefault(_state: BackgroundGameWorker, teamAbbr: string): PlayResult {
    const y = Math.floor(Math.random() * 5) + 1;
    return {
      yards: y,
      result: 'run',
      points: 0,
      description: `${teamAbbr} runs for ${y} yards.`,
      timeElapsed: Math.floor(Math.random() * 20) + 15,
    };
  }
}
