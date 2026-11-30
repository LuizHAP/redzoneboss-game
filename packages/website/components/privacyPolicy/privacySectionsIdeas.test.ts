import { describe, expect, it } from 'vitest';

import { privacySections } from './privacySections';

const section = (title: string) => {
  const found = privacySections.find((one) => one.title === title)!;
  return [...(found.paragraphs ?? []), ...(found.items ?? [])].join('\n');
};

describe("the privacy policy's ideas board lines", () => {
  it('tells what is stored: the text, the choice of name, the account and the votes', () => {
    const stored = section('O que guardamos');

    expect(stored).toMatch(/Mural de ideias: o título e a descrição que você escrever/);
    expect(stored).toMatch(/se você escolheu mostrar o nome de usuário ou ser anônimo/);
    expect(stored).toMatch(/a sua conta/);
    expect(stored).toMatch(/os votos que você der/);
  });

  it('tells that the email never shows', () => {
    expect(section('O que guardamos')).toMatch(/O seu email nunca aparece no mural/);
  });

  it("tells that an approved idea's text is shown to the game's players, with the username only if chosen", () => {
    const uses = section('Para que usamos');

    expect(uses).toMatch(/aos jogadores do jogo, o título e a descrição das ideias aprovadas/);
    expect(uses).toMatch(/seu nome de usuário só se você escolher mostrá-lo/);
  });

  it('tells that an idea waits for approval before it shows', () => {
    expect(section('Para que usamos')).toMatch(/ideias aprovadas/);
    expect(section('Por quanto tempo')).toMatch(/uma ideia recusada fica guardada com o motivo/);
  });

  it('tells that the administration sees the username of an anonymous author', () => {
    expect(section('Para que usamos')).toMatch(
      /administração do jogo veja o seu nome de usuário em toda ideia que você enviar, mesmo as anônimas/
    );
  });

  it('tells how long the ideas and votes stay', () => {
    expect(section('Por quanto tempo')).toMatch(
      /Mural de ideias: as ideias e os votos ficam até você pedir a remoção/
    );
  });
});
