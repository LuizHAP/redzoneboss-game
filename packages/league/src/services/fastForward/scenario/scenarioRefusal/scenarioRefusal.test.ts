import { describe, expect, it } from 'vitest';

import { scenarioRefusal } from './scenarioRefusal';
import { positionForTest, standingForTest } from '../../../../testing/scenarioStandingForTest';
import type { FastForwardScenario } from '../../types';

const WILD_CARD_WEEK = 18;
const DIVISIONAL_WEEK = 19;

const champion: FastForwardScenario = { kind: 'champion' };
const fired: FastForwardScenario = { kind: 'fired' };
const aliveWildCard: FastForwardScenario = { kind: 'alive', round: 'wild_card' };
const eliminatedWildCard: FastForwardScenario = { kind: 'eliminated', round: 'wild_card' };
const aliveConference: FastForwardScenario = { kind: 'alive', round: 'conference' };

const unreachable = (reason: string) => ({ kind: 'unreachable', reason });

function inPlayoffs(week: number, overrides: Parameters<typeof standingForTest>[0] = {}) {
  return standingForTest({ position: positionForTest('playoffs', week), seed: 3, ...overrides });
}

describe('a scenario refused before the run', () => {
  it('while the coach is dismissed and has not taken an offer', () => {
    expect(scenarioRefusal(champion, standingForTest({ openDismissal: true }))).toEqual(
      unreachable('o técnico está demitido e ainda não aceitou uma oferta')
    );
  });

  it('once the season is completed', () => {
    const completed = standingForTest({
      position: positionForTest('completed', 21),
      seed: 2,
      finish: 'champion',
    });

    expect(scenarioRefusal(champion, completed)).toEqual(
      unreachable('a temporada 2026 terminou; avance antes até o início da próxima temporada')
    );
  });

  it('"fired" once the regular season is over', () => {
    expect(scenarioRefusal(fired, inPlayoffs(WILD_CARD_WEEK))).toEqual(
      unreachable('a temporada regular de 2026 já terminou')
    );
  });

  it('a playoff scenario once the team is out of the playoffs', () => {
    expect(scenarioRefusal(champion, inPlayoffs(DIVISIONAL_WEEK, { finish: 'wild_card' }))).toEqual(
      unreachable('o time foi eliminado nos playoffs de 2026 (Wild Card, semana 18)')
    );
    expect(scenarioRefusal(champion, inPlayoffs(WILD_CARD_WEEK, { seed: null }))).toEqual(
      unreachable('o time ficou fora dos playoffs de 2026')
    );
  });

  it('a round already played', () => {
    expect(scenarioRefusal(eliminatedWildCard, inPlayoffs(DIVISIONAL_WEEK))).toEqual(
      unreachable('a rodada Wild Card já foi jogada')
    );
    expect(
      scenarioRefusal(
        eliminatedWildCard,
        inPlayoffs(WILD_CARD_WEEK, { teamGame: { id: 'g', status: 'completed' } })
      )
    ).toEqual(unreachable('a rodada Wild Card já foi jogada'));
  });

  it('a Wild Card scenario for the 1 seed, which has the bye', () => {
    expect(
      scenarioRefusal(aliveWildCard, inPlayoffs(WILD_CARD_WEEK, { seed: 1, teamGame: null }))
    ).toEqual(unreachable('o time é o 1º colocado e folga no Wild Card'));
  });

  it('"alive in R" where the career already stands', () => {
    expect(scenarioRefusal(aliveWildCard, inPlayoffs(WILD_CARD_WEEK))).toEqual({
      kind: 'reached',
      message: 'Cenário já alcançado: o time está vivo na rodada Wild Card, com o jogo por jogar.',
    });
  });

  it('is not refused while it lies ahead', () => {
    expect(scenarioRefusal(champion, standingForTest())).toBeNull();
    expect(scenarioRefusal(fired, standingForTest())).toBeNull();
    expect(scenarioRefusal(eliminatedWildCard, standingForTest())).toBeNull();
    expect(scenarioRefusal(aliveConference, inPlayoffs(DIVISIONAL_WEEK))).toBeNull();
    expect(scenarioRefusal(eliminatedWildCard, inPlayoffs(WILD_CARD_WEEK))).toBeNull();
  });
});
