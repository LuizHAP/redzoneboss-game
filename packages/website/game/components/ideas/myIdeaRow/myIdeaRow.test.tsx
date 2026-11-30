import type { MyIdea } from '@endzone/shared/types/ideas';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MyIdeaRow } from './myIdeaRow';

const IDEA: MyIdea = {
  id: '5c1a0000-0000-4000-8000-0000000000e1',
  title: 'Playbook próprio',
  description: 'Montar e salvar jogadas.',
  moderation: 'pending',
  declineReason: null,
  status: 'voting',
  showUsername: false,
  createdAt: '2026-11-28T15:00:00.000Z',
  votes: null,
};

describe('MyIdeaRow', () => {
  it('shows a pending idea as waiting, as Anônimo', () => {
    render(<MyIdeaRow idea={IDEA} username="lpansarini" />);

    expect(screen.getByText('Aguardando aprovação')).toBeInTheDocument();
    expect(screen.getByText('Enviada em 28/11/2026 · como Anônimo')).toBeInTheDocument();
  });

  it('shows a declined idea with the reason and the username it was sent with', () => {
    render(
      <MyIdeaRow
        idea={{ ...IDEA, moderation: 'declined', declineReason: 'Duplicada', showUsername: true }}
        username="lpansarini"
      />
    );

    expect(screen.getByText('Recusada: Duplicada')).toBeInTheDocument();
    expect(screen.getByText('Enviada em 28/11/2026 · como lpansarini')).toBeInTheDocument();
  });

  it('shows an approved idea on the board with its status and votes', () => {
    render(
      <MyIdeaRow
        idea={{ ...IDEA, moderation: 'approved', status: 'done', votes: 12 }}
        username="lpansarini"
      />
    );

    expect(screen.getByText('No mural')).toBeInTheDocument();
    expect(screen.getByText('Feito')).toBeInTheDocument();
    expect(screen.getByText('12 votos')).toBeInTheDocument();
  });
});
