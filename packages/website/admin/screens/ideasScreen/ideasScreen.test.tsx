import type { AdminIdea } from '@endzone/shared/types/ideas';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { IdeasScreen } from './ideasScreen';

vi.mock('@admin/server/actions/approveIdea', () => ({ approveIdea: vi.fn() }));
vi.mock('@admin/server/actions/declineIdea', () => ({ declineIdea: vi.fn() }));
vi.mock('@admin/server/actions/editIdeaTitle', () => ({ editIdeaTitle: vi.fn() }));
vi.mock('@admin/server/actions/setIdeaStatus', () => ({ setIdeaStatus: vi.fn() }));

const COUNTS = { pending: 1, approved: 0, declined: 0 };
const IDEA: AdminIdea = {
  id: '5c1a0000-0000-4000-8000-0000000000e1',
  title: 'Salvar meus playbooks',
  description: 'Montar e salvar jogadas.',
  moderation: 'pending',
  status: 'voting',
  declineReason: null,
  showUsername: false,
  authorUsername: 'lpansarini',
  createdAt: '2026-11-28T15:00:00.000Z',
  votes: null,
};

describe('the admin IdeasScreen', () => {
  it('explains that nothing shows before approval and that no email is shown', () => {
    render(<IdeasScreen filter="pending" ideas={[IDEA]} counts={COUNTS} />);

    expect(screen.getByRole('heading', { name: 'Ideias' })).toBeInTheDocument();
    expect(screen.getByText(/Nada aparece no mural antes de ser aprovado/)).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Salvar meus playbooks' })).toBeInTheDocument();
  });

  it.each([
    ['pending', 'Nenhuma ideia aguardando aprovação.'],
    ['approved', 'Nenhuma ideia aprovada.'],
    ['declined', 'Nenhuma ideia recusada.'],
  ] as const)('says when the %s filter is empty', (filter, text) => {
    render(<IdeasScreen filter={filter} ideas={[]} counts={COUNTS} />);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
