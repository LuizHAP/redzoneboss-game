import { describe, expect, it } from 'vitest';

import { privacySections } from './privacySections';

const section = (title: string) => privacySections.find((candidate) => candidate.title === title);
const itemsOf = (title: string) => section(title)?.items ?? [];

describe('the privacy policy and the friend groups', () => {
  it('tells that the username, the team and the points are shown to the members, and the email never is', () => {
    expect(itemsOf('Para que usamos')).toContain(
      'Mostrar o seu nome de usuário, o seu time e os seus pontos aos membros dos grupos em que você entrar. O seu email nunca aparece.'
    );
  });

  it('tells that the attempts keep the account and the time, not the code, and are erased after 7 days', () => {
    const stored = itemsOf('O que guardamos').find((item) => item.startsWith('Grupos de amigos'));

    expect(stored).toContain(
      'as tentativas de código errado (a sua conta e a hora, nunca o código digitado)'
    );
    expect(stored).toContain('que apagamos depois de 7 dias');
  });

  it('tells why the attempts are limited and how long a group is kept', () => {
    expect(itemsOf('Para que usamos')).toContain(
      'Limitar as tentativas de código para entrar em grupos.'
    );
    expect(itemsOf('Por quanto tempo')).toContain(
      'Grupos de amigos: até você sair do grupo ou ser removido dele; o grupo acaba quando o último membro sai.'
    );
  });
});
