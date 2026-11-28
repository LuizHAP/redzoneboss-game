import { describe, expect, it } from 'vitest';

import { scenarioFailure, scenarioReached } from './scenarioOutcome';
import { positionForTest, standingForTest } from '../../../../testing/scenarioStandingForTest';
import type { FastForwardScenario, FastForwardStep } from '../../types';

const WILD_CARD_WEEK = 18;
const DIVISIONAL_WEEK = 19;

function stepOf(week: number, dismissal: FastForwardStep['dismissal'] = null): FastForwardStep {
  return {
    closed: { kind: 'week', week, team: { kind: 'bye' } },
    position: positionForTest('regular', week + 1),
    ms: 1,
    dismissal,
  };
}

function inPlayoffs(week: number, overrides: Parameters<typeof standingForTest>[0] = {}) {
  return standingForTest({ position: positionForTest('playoffs', week), seed: 3, ...overrides });
}

describe('the "fired" scenario', () => {
  const fired: FastForwardScenario = { kind: 'fired' };

  it('is reached at the week a dismissal is written, whatever its reason', () => {
    expect(scenarioReached(fired, standingForTest(), stepOf(9, 'losing_streak'))).toBe(true);
    expect(
      scenarioReached(
        fired,
        standingForTest({ position: positionForTest('playoffs', WILD_CARD_WEEK) }),
        stepOf(17, 'black_monday')
      )
    ).toBe(true);
    expect(scenarioReached(fired, standingForTest(), stepOf(5))).toBe(false);
    expect(scenarioFailure(fired, standingForTest(), stepOf(5))).toBeNull();
  });

  it('fails when the regular season ends with no dismissal', () => {
    const playoffs = standingForTest({ position: positionForTest('playoffs', WILD_CARD_WEEK) });

    expect(scenarioFailure(fired, playoffs, stepOf(17))).toBe(
      'a temporada regular terminou sem demissão'
    );
  });
});

describe('a playoff scenario', () => {
  const aliveDivisional: FastForwardScenario = { kind: 'alive', round: 'divisional' };
  const eliminatedWildCard: FastForwardScenario = { kind: 'eliminated', round: 'wild_card' };

  it('"alive in R" is reached at round R, seeded, alive, before its game', () => {
    const step = stepOf(WILD_CARD_WEEK);

    expect(scenarioReached(aliveDivisional, inPlayoffs(DIVISIONAL_WEEK), step)).toBe(true);
    expect(scenarioReached(aliveDivisional, inPlayoffs(WILD_CARD_WEEK), step)).toBe(false);
    expect(
      scenarioReached(
        aliveDivisional,
        inPlayoffs(DIVISIONAL_WEEK, { teamGame: { id: 'g', status: 'completed' } }),
        step
      )
    ).toBe(false);
    expect(
      scenarioReached(aliveDivisional, inPlayoffs(DIVISIONAL_WEEK, { finish: 'wild_card' }), step)
    ).toBe(false);
  });

  it('"eliminated in R" is reached once the team is out in round R, and champion with the title', () => {
    const step = stepOf(WILD_CARD_WEEK);

    expect(
      scenarioReached(
        eliminatedWildCard,
        inPlayoffs(DIVISIONAL_WEEK, { finish: 'wild_card' }),
        step
      )
    ).toBe(true);
    expect(scenarioReached(eliminatedWildCard, inPlayoffs(DIVISIONAL_WEEK), step)).toBe(false);
    const completed = standingForTest({
      position: positionForTest('completed', 21),
      seed: 2,
      finish: 'champion',
    });
    expect(scenarioReached({ kind: 'champion' }, completed, step)).toBe(true);
    expect(scenarioReached({ kind: 'champion' }, inPlayoffs(21), step)).toBe(false);
  });

  it('goes on while nothing went wrong', () => {
    expect(scenarioFailure(aliveDivisional, standingForTest(), stepOf(3))).toBeNull();
    expect(scenarioFailure(aliveDivisional, inPlayoffs(WILD_CARD_WEEK), stepOf(17))).toBeNull();
  });

  it('fails when the team is not seeded once the playoffs started', () => {
    expect(
      scenarioFailure(aliveDivisional, inPlayoffs(WILD_CARD_WEEK, { seed: null }), stepOf(17))
    ).toBe('o time não se classificou para os playoffs');
  });

  it('fails a Wild Card scenario when the team is the 1 seed', () => {
    expect(
      scenarioFailure(eliminatedWildCard, inPlayoffs(WILD_CARD_WEEK, { seed: 1 }), stepOf(17))
    ).toBe('o time terminou com a 1ª posição, que folga no Wild Card');
    expect(
      scenarioFailure(aliveDivisional, inPlayoffs(WILD_CARD_WEEK, { seed: 1 }), stepOf(17))
    ).toBeNull();
  });

  it('fails when the team is eliminated in another round', () => {
    expect(
      scenarioFailure(
        aliveDivisional,
        inPlayoffs(DIVISIONAL_WEEK, { finish: 'wild_card' }),
        stepOf(18)
      )
    ).toBe('o time foi eliminado na rodada Wild Card');
    expect(
      scenarioFailure({ kind: 'champion' }, inPlayoffs(21, { finish: 'conference' }), stepOf(20))
    ).toBe('o time foi eliminado na rodada Final de conferência');
  });

  it('fails when the coach is dismissed on the way', () => {
    expect(scenarioFailure(aliveDivisional, standingForTest(), stepOf(9, 'losing_streak'))).toBe(
      'o técnico foi demitido na semana 9'
    );
    expect(scenarioReached(aliveDivisional, standingForTest(), stepOf(9, 'losing_streak'))).toBe(
      false
    );
  });
});
