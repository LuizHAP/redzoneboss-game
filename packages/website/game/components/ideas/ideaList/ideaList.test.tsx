import type { BoardIdea } from '@endzone/shared/types/ideas';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { IdeaList } from './ideaList';

vi.mock('@game/server/actions/ideas/setIdeaVote', () => ({ setIdeaVote: vi.fn() }));

function idea(overrides: Partial<BoardIdea>): BoardIdea {
  return {
    id: '5c1a0000-0000-4000-8000-0000000000e1',
    title: 'Título',
    description: 'Descrição longa o bastante',
    status: 'voting',
    createdAt: '2026-11-02T15:00:00.000Z',
    author: null,
    votes: 1,
    voted: false,
    ...overrides,
  };
}

describe('IdeaList', () => {
  it('keeps the order given and shows each idea with its author and date', () => {
    render(
      <IdeaList
        ideas={[
          idea({ id: 'a', title: 'Primeira', author: 'ricardo_sf', votes: 47, status: 'planned' }),
          idea({ id: 'b', title: 'Segunda', author: null, votes: 3 }),
        ]}
      />
    );

    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => within(row).getByRole('heading').textContent)).toEqual([
      'Primeira',
      'Segunda',
    ]);
    expect(rows[0]).toHaveTextContent('Planejado');
    expect(rows[0]).toHaveTextContent('ricardo_sf · 02/11/2026');
    expect(rows[1]).toHaveTextContent('Anônimo · 02/11/2026');
    expect(screen.getByRole('region', { name: 'Ideias ordenadas por votos' })).toBeInTheDocument();
  });

  it('closes voting on a Feito idea', () => {
    render(<IdeaList ideas={[idea({ status: 'done', votes: 12 })]} />);

    expect(screen.getByRole('button', { name: 'Encerrada, 12 votos' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('renders markup and links as text and keeps the line breaks', () => {
    render(
      <IdeaList
        ideas={[
          idea({
            description: '<b>x</b> veja https://exemplo.com/a\nsegunda linha',
            title: 'a'.repeat(60),
          }),
        ]}
      />
    );

    const row = screen.getByRole('listitem');
    const description = within(row).getByText(/segunda linha/);
    expect(description.querySelector('b')).toBeNull();
    expect(description.querySelector('a')).toBeNull();
    expect(description).toHaveTextContent('<b>x</b> veja https://exemplo.com/a');
    expect(description.className).toContain('whitespace-pre-line');
    expect(description.className).toContain('break-words');
    expect(within(row).getByRole('heading').className).toContain('break-words');
  });
});
