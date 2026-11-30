import type { MyIdea } from '@endzone/shared/types/ideas';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MyIdeasScreen } from './myIdeasScreen';

const IDEA: MyIdea = {
  id: 'a',
  title: 'Playbook próprio',
  description: 'Montar e salvar jogadas.',
  moderation: 'pending',
  declineReason: null,
  status: 'voting',
  showUsername: false,
  createdAt: '2026-11-28T15:00:00.000Z',
  votes: null,
};
const QUOTA = { used: 1, limit: 3, nextSlotAt: null };

describe('MyIdeasScreen', () => {
  it('says only the author sees the page and how many ideas of 3 were sent', () => {
    render(<MyIdeasScreen ideas={[IDEA]} quota={QUOTA} username="lpansarini" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Minhas ideias' })).toBeInTheDocument();
    expect(
      screen.getByText('Só você vê esta página. 1 de 3 ideias nos últimos 7 dias.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Ideias' })).toHaveAttribute('href', '/play/ideas');
    expect(screen.getByText('Playbook próprio')).toBeInTheDocument();
  });

  it('invites a first idea when nothing was sent', () => {
    render(
      <MyIdeasScreen
        ideas={[]}
        quota={{ used: 0, limit: 3, nextSlotAt: null }}
        username="lpansarini"
      />
    );

    expect(screen.getByText('Você ainda não enviou nenhuma ideia.')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Enviar ideia' })[0]).toHaveAttribute(
      'href',
      '/play/ideas/new'
    );
    expect(screen.queryByRole('list')).toBeNull();
  });
});
