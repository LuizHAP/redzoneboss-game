/**
 * Special teams play execution logic - extracted from PlayExecutionService
 */

import { SCORING } from '@endzone/shared/constants/scoring.constants';

import type { PlayResult, BackgroundGameWorker } from '../types';

export function executePunt(state: BackgroundGameWorker): PlayResult {
  const teamAbbr =
    state.possession === 'home'
      ? (state.homeTeamAbbreviation ?? 'Home')
      : (state.awayTeamAbbreviation ?? 'Away');
  const defenseAbbr =
    state.possession === 'home'
      ? (state.awayTeamAbbreviation ?? 'Away')
      : (state.homeTeamAbbreviation ?? 'Home');

  const punt = Math.floor(Math.random() * 15) + 35;
  const ret = Math.floor(Math.random() * 20) + 5;
  const newYL = Math.min(99, Math.max(1, state.yardLine + punt - ret));

  return {
    yards: newYL - state.yardLine,
    result: 'punt',
    points: 0,
    description: `${teamAbbr} punts ${punt} yds, ${defenseAbbr} returns ${ret}.`,
    timeElapsed: 8,
  };
}

export function executeFieldGoal(state: BackgroundGameWorker): PlayResult {
  const teamAbbr =
    state.possession === 'home'
      ? (state.homeTeamAbbreviation ?? 'Home')
      : (state.awayTeamAbbreviation ?? 'Away');

  const dist = 100 - state.yardLine + 17;
  const roll = Math.random();
  let rate = 0.95;

  if (dist >= 50) rate = 0.5;
  else if (dist >= 40) rate = 0.8;
  else if (dist >= 35) rate = 0.9;

  if (roll < rate) {
    return {
      yards: 0,
      result: 'field_goal',
      points: SCORING.FIELD_GOAL,
      description: `${teamAbbr} FG GOOD from ${dist}!`,
      timeElapsed: 8,
    };
  }

  return {
    yards: 0,
    result: 'missed',
    points: 0,
    description: `${teamAbbr} FG NO GOOD from ${dist}.`,
    timeElapsed: 8,
  };
}

export function executeKickoff(state: BackgroundGameWorker): PlayResult {
  const teamAbbr =
    state.possession === 'home'
      ? (state.homeTeamAbbreviation ?? 'Home')
      : (state.awayTeamAbbreviation ?? 'Away');
  const defenseAbbr =
    state.possession === 'home'
      ? (state.awayTeamAbbreviation ?? 'Away')
      : (state.homeTeamAbbreviation ?? 'Home');

  const roll = Math.random();

  if (roll < 0.15) {
    return {
      yards: 0,
      result: 'touchback',
      points: 0,
      description: `${teamAbbr} touchback! ${defenseAbbr} at 25.`,
      timeElapsed: 5,
    };
  }

  const kick = Math.floor(Math.random() * 15) + 60;
  const ret = Math.floor(Math.random() * 40) + 10;
  const end = Math.min(99, Math.max(1, 35 + kick - ret));

  return {
    yards: end - 35,
    result: 'kickoff',
    points: 0,
    description: `${teamAbbr} kicks ${kick} yds, ${defenseAbbr} returns ${ret}.`,
    timeElapsed: 8,
  };
}
