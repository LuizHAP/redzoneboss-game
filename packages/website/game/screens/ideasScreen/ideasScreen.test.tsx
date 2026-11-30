import type { BoardIdea } from '@endzone/shared/types/ideas';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IdeasScreen } from './ideasScreen';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/server/actions/ideas/setIdeaVote', () => ({ setIdeaVote: vi.fn() }));

const IDEA: BoardIdea = {
  id: '5c1a0000-0000-4000-8000-0000000000e1',
  title: 'Playbook próprio',
  description: 'Montar e salvar jogadas ofensivas.',
  status: 'voting',
  createdAt: '2026-11-05T15:00:00.000Z',
  author: null,
  votes: 31,
  voted: true,
};

beforeEach(() => vi.clearAllMocks());

describe('IdeasScreen', () => {
  it('shows the fixed notice above the list, the links and the ideas', () => {
    render(<IdeasScreen ideas={[IDEA]} votedCount={1} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ideias' })).toBeInTheDocument();
    const notice = screen.getByRole('note');
    const list = screen.getByRole('list');
    expect(notice.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Minhas ideias' })).toHaveAttribute(
      'href',
      '/play/ideas/mine'
    );
    expect(screen.getByRole('link', { name: 'Enviar ideia' })).toHaveAttribute(
      'href',
      '/play/ideas/new'
    );
    expect(screen.getByText('Playbook próprio')).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('ideas_viewed', { idea_count: 1, voted_count: 1 });
  });

  it('shows the empty state with the way to send the first idea', () => {
    render(<IdeasScreen ideas={[]} votedCount={0} />);

    expect(screen.getByText('Ainda não há ideias. Envie a primeira.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Enviar ideia' }).length).toBeGreaterThan(0);
  });
});
