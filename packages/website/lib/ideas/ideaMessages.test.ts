import { describe, expect, it } from 'vitest';

import { ideaMessages, ideaStatusLabels, limitReachedMessage, quotaLine } from './ideaMessages';

describe('the ideas copy', () => {
  it('words the board', () => {
    expect(ideaMessages.notice).toBe('Votar não garante que a ideia será feita.');
    expect(ideaMessages.empty).toBe('Ainda não há ideias. Envie a primeira.');
    expect(ideaMessages.anonymous).toBe('Anônimo');
    expect(ideaMessages.send).toBe('Enviar ideia');
    expect(ideaMessages.mine).toBe('Minhas ideias');
    expect([ideaMessages.vote, ideaMessages.voted, ideaMessages.closed]).toEqual([
      'Votar',
      'Votado',
      'Encerrada',
    ]);
    expect(ideaMessages.voteRefused).toBe('Esta ideia não está disponível para voto.');
    expect(ideaMessages.voteFailed).toBe('Não foi possível registrar seu voto. Tente de novo.');
    expect(ideaMessages.loading).toBe('Carregando ideias…');
    expect(ideaMessages.loadFailed).toBe('Não foi possível carregar as ideias.');
    expect(ideaMessages.retry).toBe('Tentar de novo');
  });

  it('words the form', () => {
    expect(ideaMessages.titleError).toBe('Escreva um título de 3 a 80 caracteres.');
    expect(ideaMessages.descriptionTooLong).toBe('A descrição passa de 500 caracteres.');
    expect(ideaMessages.descriptionError).toBe('Escreva uma descrição de 10 a 500 caracteres.');
    expect(ideaMessages.usernameNotChosen).toBe(
      'Escolha seu nome de usuário para aparecer com ele.'
    );
    expect(ideaMessages.sent).toBe('Ideia enviada. Ela aparece no mural depois de aprovada.');
    expect(ideaMessages.submitFailed).toBe(
      'Não foi possível enviar sua ideia. Tente de novo em instantes.'
    );
  });

  it('builds the weekly limit message from the constants and the day', () => {
    expect(limitReachedMessage('2026-12-01T12:00:00.000Z')).toBe(
      'Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em 01/12.'
    );
  });

  it('builds the quota line of the own list', () => {
    expect(quotaLine(1)).toBe('Só você vê esta página. 1 de 3 ideias nos últimos 7 dias.');
  });

  it('names the four statuses', () => {
    expect(ideaStatusLabels).toEqual({
      voting: 'Em votação',
      planned: 'Planejado',
      in_progress: 'Em andamento',
      done: 'Feito',
    });
  });
});
