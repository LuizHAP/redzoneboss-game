import { describe, expect, it } from 'vitest';

import { scenarioNeed } from './scenarioNeed';
import { positionForTest, standingForTest } from '../../../../testing/scenarioStandingForTest';
import type { FastForwardScenario } from '../../types';

const WILD_CARD_WEEK = 18;
const DIVISIONAL_WEEK = 19;
const SUPER_BOWL_WEEK = 21;

const playoffs = (week: number) => standingForTest({ position: positionForTest('playoffs', week) });

describe('the result a scenario needs from the team game', () => {
  it('is a loss for every game of a "fired" run', () => {
    const fired: FastForwardScenario = { kind: 'fired' };

    expect(scenarioNeed(fired, standingForTest())).toBe('loss');
    expect(scenarioNeed(fired, standingForTest({ lostLastGame: true }))).toBe('loss');
  });

  it('is a win in every playoff round before R, and a loss in R only when eliminated there', () => {
    const eliminated: FastForwardScenario = { kind: 'eliminated', round: 'divisional' };
    const alive: FastForwardScenario = { kind: 'alive', round: 'super_bowl' };

    expect(scenarioNeed(eliminated, playoffs(WILD_CARD_WEEK))).toBe('win');
    expect(scenarioNeed(eliminated, playoffs(DIVISIONAL_WEEK))).toBe('loss');
    expect(scenarioNeed(alive, playoffs(DIVISIONAL_WEEK))).toBe('win');
    expect(scenarioNeed({ kind: 'champion' }, playoffs(SUPER_BOWL_WEEK))).toBe('win');
  });

  it('is a win in the regular season for the scenarios past the Wild Card and champion', () => {
    const leader = standingForTest({ winPoints: 9, bestOtherWinPoints: 4 });

    expect(scenarioNeed({ kind: 'alive', round: 'divisional' }, leader)).toBe('win');
    expect(scenarioNeed({ kind: 'eliminated', round: 'conference' }, leader)).toBe('win');
    expect(scenarioNeed({ kind: 'alive', round: 'super_bowl' }, leader)).toBe('win');
    expect(scenarioNeed({ kind: 'champion' }, leader)).toBe('win');
  });

  it('stays one win behind the conference leader in the regular season for a Wild Card scenario', () => {
    const wildCard: FastForwardScenario = { kind: 'eliminated', round: 'wild_card' };
    const aliveWildCard: FastForwardScenario = { kind: 'alive', round: 'wild_card' };

    expect(scenarioNeed(wildCard, standingForTest({ lastConferenceWeek: true }))).toBe(
      'wildCardSeed'
    );
    expect(
      scenarioNeed(
        wildCard,
        standingForTest({ lostLastGame: true, winPoints: 8, bestOtherWinPoints: 5 })
      )
    ).toBe('win');
    expect(scenarioNeed(wildCard, standingForTest({ winPoints: 6, bestOtherWinPoints: 6 }))).toBe(
      'loss'
    );
    expect(
      scenarioNeed(aliveWildCard, standingForTest({ winPoints: 7, bestOtherWinPoints: 6 }))
    ).toBe('loss');
    expect(scenarioNeed(wildCard, standingForTest({ winPoints: 5, bestOtherWinPoints: 6 }))).toBe(
      'loss'
    );
    expect(scenarioNeed(wildCard, standingForTest({ winPoints: 4, bestOtherWinPoints: 6 }))).toBe(
      'win'
    );
  });
});
