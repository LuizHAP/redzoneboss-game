import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupBoardNote } from './groupBoardNote';

import { GROUP_ROWS, makeGroupBoard } from '@game/__tests__/mocks/groupPage';

const NOW = new Date('2026-11-11T12:00:00.000Z');

describe('GroupBoardNote', () => {
  it('tells the week board starts Monday and lists every member, with the days left', () => {
    const { container } = render(
      <GroupBoardNote board={makeGroupBoard('week', GROUP_ROWS)} now={NOW} />
    );

    expect(container.textContent).toBe(
      'Pontos desta semana, de segunda 00:00 UTC até agora. Todos os membros aparecem, com 0 ponto quando ainda não jogaram. Recomeça em 5 dias.'
    );
  });

  it('says 1 dia in the singular on the last day', () => {
    const { container } = render(
      <GroupBoardNote
        board={makeGroupBoard('week', GROUP_ROWS)}
        now={new Date('2026-11-15T12:00:00.000Z')}
      />
    );

    expect(container.textContent).toMatch(/Recomeça em 1 dia\.$/);
  });

  it("tells the season board is each member's best season", () => {
    const { container } = render(
      <GroupBoardNote board={makeGroupBoard('season', GROUP_ROWS)} now={NOW} />
    );

    expect(container.textContent).toBe(
      'Melhor temporada de cada membro. Todos os membros aparecem, com 0 ponto quando ainda não jogaram.'
    );
  });

  it('tells the career board counts every game', () => {
    const { container } = render(
      <GroupBoardNote board={makeGroupBoard('career', GROUP_ROWS)} now={NOW} />
    );

    expect(container.textContent).toBe(
      'Todos os jogos de cada membro, em todas as temporadas. Todos os membros aparecem, com 0 ponto quando ainda não jogaram.'
    );
  });
});
