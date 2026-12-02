import { describe, expect, it } from 'vitest';

import {
  aiPlayedFor,
  championText,
  closesIn,
  inviteTitle,
  LEAGUE_TEXTS,
  leagueRefusalMessage,
  takenBy,
  weekLabel,
} from './leagueMessages';

describe('league messages', () => {
  it.each([
    [
      'already_in_league',
      'Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra.',
    ],
    ['club_taken', 'Este clube já tem técnico. Escolha outro.'],
    ['not_enough_humans', 'É preciso pelo menos 2 técnicos para começar.'],
    ['week_closed', 'A semana já fechou.'],
    ['group_limit', 'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.'],
    [
      'username_not_chosen',
      'Escolha seu nome de usuário antes de entrar em uma liga, ele aparece para os membros.',
    ],
    ['not_found', 'Liga não encontrada.'],
    ['not_owner', 'Só o dono da liga pode fazer isso.'],
    ['not_seated', 'Escolha um clube antes de marcar pronto.'],
    ['already_seated', 'Você já tem um clube nesta liga.'],
    ['already_started', 'A liga já começou.'],
    ['admin_account', 'Contas de administrador não assumem clubes em ligas.'],
    ['no_solo_career', 'Você ainda não tem uma carreira própria.'],
    ['solo_only', 'Não disponível em uma liga com amigos.'],
    ['human_game_live', 'Jogos entre dois técnicos ainda não podem ser jogados ao vivo.'],
    ['invalid_name', 'O nome deve ter de 3 a 30 caracteres.'],
    ['invalid_time', 'Escolha um horário válido.'],
    ['unknown_club', 'Escolha um clube da lista.'],
  ] as const)('says %s as the contract has it', (code, text) => {
    expect(leagueRefusalMessage(code)).toBe(text);
  });

  it('keeps the spec messages verbatim', () => {
    expect(LEAGUE_TEXTS.confirmAiPlays).toBe('Seu jogo será jogado pela IA. Marcar como pronto?');
    expect(LEAGUE_TEXTS.closedByOwner).toBe('Fechada pelo dono.');
    expect(LEAGUE_TEXTS.liveLost).toBe('Conexão ao vivo perdida.');
    expect(LEAGUE_TEXTS.seasonNextMissing).toBe(
      'A próxima temporada ainda não está disponível nas ligas com amigos.'
    );
    expect(LEAGUE_TEXTS.confirmAiPlaysVsHuman).toBe(
      'O jogo contra outro técnico será jogado pela IA, para os dois. Marcar como pronto?'
    );
  });

  it('builds the screen strings', () => {
    expect(takenBy('ana_blitz')).toBe('Técnico: ana_blitz');
    expect(weekLabel(4)).toBe('Semana 4');
    expect(championText('Green Bay Packers')).toBe('Campeão: Green Bay Packers.');
    expect(inviteTitle('Os Amigos')).toBe('Você foi convidado para a liga Os Amigos.');
    expect(aiPlayedFor(['ana', 'bia'])).toBe('A IA jogou por ana, bia.');
    expect(closesIn(135)).toBe('Fecha em 2 h 15 min');
    expect(closesIn(40)).toBe('Fecha em 40 min');
    expect(LEAGUE_TEXTS.groupAction).toBe('Criar liga com amigos');
    expect(LEAGUE_TEXTS.closing).toBe('Fechando a semana…');
  });
});
