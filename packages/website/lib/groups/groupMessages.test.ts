import type { GroupRefusalCode } from '@endzone/shared/types/groups';
import { describe, expect, it } from 'vitest';

import { GROUP_TEXTS, groupRefusalMessage } from './groupMessages';

const CODES: GroupRefusalCode[] = [
  'wrong_code',
  'group_full',
  'locked',
  'group_limit',
  'username_not_chosen',
  'not_found',
  'not_owner',
  'is_owner',
];

describe('groupRefusalMessage', () => {
  it.each([
    ['wrong_code', 'Código não encontrado. Confira com quem te convidou.'],
    ['group_full', 'Este grupo está cheio (20 de 20).'],
    ['group_limit', 'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.'],
    [
      'username_not_chosen',
      'Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.',
    ],
    ['not_found', 'Grupo não encontrado.'],
    ['not_owner', 'Só o dono do grupo pode fazer isso.'],
    ['is_owner', 'O dono sai do grupo pelo botão Sair do grupo.'],
  ] as const)('says %s word for word', (code, text) => {
    expect(groupRefusalMessage(code)).toBe(text);
  });

  it('puts the minutes left in the locked text', () => {
    expect(groupRefusalMessage('locked', 12)).toBe(
      'Muitas tentativas. Tente de novo em 12 minutos.'
    );
  });

  it('says "1 minuto" for one minute', () => {
    expect(groupRefusalMessage('locked', 1)).toBe('Muitas tentativas. Tente de novo em 1 minuto.');
  });

  it('gives each code its own text', () => {
    const texts = CODES.map((code) => groupRefusalMessage(code, 5));

    expect(new Set(texts).size).toBe(CODES.length);
  });
});

describe('GROUP_TEXTS', () => {
  it('holds the other fixed texts word for word', () => {
    expect(GROUP_TEXTS).toEqual({
      alreadyMember: 'Você já está neste grupo.',
      invalidName: 'O nome deve ter de 3 a 30 caracteres.',
      rotated: 'Código trocado. O código antigo não vale mais.',
      failed: 'Não foi possível concluir. Tente de novo.',
    });
  });
});
