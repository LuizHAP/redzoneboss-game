import { describe, expect, it } from 'vitest';

import { privacySections } from './privacySections';

const itemsOf = (title: string) =>
  privacySections.find((candidate) => candidate.title === title)?.items ?? [];

describe('the privacy policy and the friends leagues', () => {
  it('tells that the username, the club and the results are shown to the members, and the email never is', () => {
    expect(itemsOf('Para que usamos')).toContain(
      'Mostrar o seu nome de usuário, o seu clube, se você está pronto e os resultados da liga aos membros das ligas em que você entrar. O seu email nunca aparece.'
    );
  });

  it('tells what a league keeps about the club, the readiness and how each week closed', () => {
    const stored = itemsOf('O que guardamos').find((item) => item.startsWith('Ligas com amigos'));

    expect(stored).toContain('o clube que você assume');
    expect(stored).toContain('se marcou "pronto" na semana aberta');
    expect(stored).toContain('como cada semana fechou');
    expect(stored).toContain('quais clubes a IA jogou');
  });

  it('tells that the championship is deleted when the last human leaves', () => {
    expect(itemsOf('Por quanto tempo')).toContain(
      'Ligas com amigos: até você sair da liga ou ser removido dela; o campeonato da liga é apagado quando o último técnico sai.'
    );
  });
});
