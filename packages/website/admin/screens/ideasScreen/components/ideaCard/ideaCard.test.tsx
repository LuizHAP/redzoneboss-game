import type { AdminIdea } from '@endzone/shared/types/ideas';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IdeaCard } from './ideaCard';

const approveIdea = vi.fn();
vi.mock('@admin/server/actions/approveIdea', () => ({
  approveIdea: (input: unknown) => approveIdea(input),
}));
vi.mock('@admin/server/actions/declineIdea', () => ({ declineIdea: vi.fn() }));
vi.mock('@admin/server/actions/editIdeaTitle', () => ({ editIdeaTitle: vi.fn() }));
vi.mock('@admin/server/actions/setIdeaStatus', () => ({ setIdeaStatus: vi.fn() }));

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

beforeEach(() => approveIdea.mockReset());

describe('IdeaCard', () => {
  it('shows a pending idea with the author, the choice and its three buttons', () => {
    render(<IdeaCard idea={IDEA} />);

    expect(screen.getByRole('heading', { name: 'Salvar meus playbooks' })).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();
    expect(
      screen.getByText('por lpansarini · anônima no mural · enviada em 28/11/2026')
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Aprovar',
      'Recusar',
      'Editar título',
    ]);
  });

  it('says when the name shows on the board', () => {
    render(<IdeaCard idea={{ ...IDEA, showUsername: true }} />);

    expect(screen.getByText(/mostra o nome no mural/)).toBeInTheDocument();
  });

  it('shows the status select and the votes of an approved idea', () => {
    render(<IdeaCard idea={{ ...IDEA, moderation: 'approved', votes: 12, status: 'done' }} />);

    expect(screen.getByText('Aprovada')).toBeInTheDocument();
    expect(screen.getByText('12 votos')).toBeInTheDocument();
    expect(screen.getByLabelText('Status no mural')).toHaveValue('done');
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Recusar',
      'Editar título',
    ]);
  });

  it('shows the reason of a declined idea and offers Aprovar again', () => {
    render(
      <IdeaCard idea={{ ...IDEA, moderation: 'declined', declineReason: 'Já existe a ideia X' }} />
    );

    expect(screen.getByText('Recusada: Já existe a ideia X')).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Aprovar',
      'Editar título',
    ]);
  });

  it('approves on a click and shows a refusal', async () => {
    approveIdea.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Só uma ideia pendente ou recusada pode ser aprovada.',
    });
    render(<IdeaCard idea={IDEA} />);

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }));

    expect(approveIdea).toHaveBeenCalledWith({ id: IDEA.id });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Só uma ideia pendente ou recusada pode ser aprovada.'
    );
  });

  it('opens the decline form and the title form inline', async () => {
    render(<IdeaCard idea={IDEA} />);

    await userEvent.click(screen.getByRole('button', { name: 'Recusar' }));
    expect(screen.getByLabelText('Motivo da recusa')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await userEvent.click(screen.getByRole('button', { name: 'Editar título' }));
    expect(screen.getByLabelText('Título')).toHaveValue('Salvar meus playbooks');
  });

  it('has buttons at least 44 px tall on a phone and no email anywhere', () => {
    const { container } = render(<IdeaCard idea={IDEA} />);

    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toContain('min-h-11');
    }
    expect(container.innerHTML).not.toMatch(/@|email/i);
  });
});
