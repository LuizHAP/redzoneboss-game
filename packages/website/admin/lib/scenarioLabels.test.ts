import { describe, expect, it } from 'vitest';

import {
  roundLabel,
  scenarioLabel,
  scenarioReachedMessage,
  scenarioStopLine,
} from './scenarioLabels';

describe('the scenario labels of the fast-forward screen', () => {
  it('names the four playoff rounds', () => {
    expect(roundLabel('wild_card')).toBe('Wild Card');
    expect(roundLabel('divisional')).toBe('Divisional');
    expect(roundLabel('conference')).toBe('Final de conferência');
    expect(roundLabel('super_bowl')).toBe('Super Bowl');
  });

  it('names each scenario', () => {
    expect(scenarioLabel({ kind: 'alive', round: 'wild_card' })).toBe('vivo na rodada Wild Card');
    expect(scenarioLabel({ kind: 'eliminated', round: 'divisional' })).toBe(
      'eliminado na rodada Divisional'
    );
    expect(scenarioLabel({ kind: 'champion' })).toBe('campeão');
    expect(scenarioLabel({ kind: 'fired' })).toBe('técnico demitido');
  });

  it('says where each scenario will stop', () => {
    expect(scenarioStopLine({ kind: 'eliminated', round: 'divisional' })).toBe(
      'Vai parar logo depois da rodada Divisional.'
    );
    expect(scenarioStopLine({ kind: 'alive', round: 'super_bowl' })).toBe(
      'Vai parar antes do jogo do time na rodada Super Bowl.'
    );
    expect(scenarioStopLine({ kind: 'champion' })).toBe(
      'Vai parar no fim do Super Bowl, com o título.'
    );
    expect(scenarioStopLine({ kind: 'fired' })).toBe('Vai parar na semana da demissão.');
  });

  it('says the scenario was reached and how many games had their result chosen', () => {
    const eliminated = { kind: 'eliminated', round: 'divisional' } as const;

    expect(scenarioReachedMessage(eliminated, 2)).toBe(
      'Cenário alcançado: eliminado na rodada Divisional. 2 jogos do time tiveram o resultado escolhido.'
    );
    expect(scenarioReachedMessage(eliminated, 1)).toBe(
      'Cenário alcançado: eliminado na rodada Divisional. 1 jogo do time teve o resultado escolhido.'
    );
    expect(scenarioReachedMessage({ kind: 'champion' }, 0)).toBe(
      'Cenário alcançado: campeão. Nenhum jogo do time precisou ter o resultado escolhido.'
    );
  });
});
