import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InvitesScreen } from './invitesScreen';

import type { InviteRow } from '@admin/lib/types';

const resendWelcome = vi.fn();
const revokeInvite = vi.fn();
vi.mock('@admin/server/actions/resendWelcome', () => ({
  resendWelcome: (input: unknown) => resendWelcome(input),
}));
vi.mock('@admin/server/actions/revokeInvite', () => ({
  revokeInvite: (input: unknown) => revokeInvite(input),
}));

function row(email: string, extra: Partial<InviteRow> = {}): InviteRow {
  return {
    email,
    invitedAt: '2026-10-24T12:12:00.000Z',
    invitedBy: null,
    revokedAt: null,
    welcome: null,
    hasAccount: false,
    franchise: null,
    gamesPlayed: 0,
    lastGameAt: null,
    lastAccessAt: null,
    ...extra,
  };
}

const ROWS = [
  row('coach.alpha@example.com', {
    invitedBy: 'Luiz',
    welcome: { status: 'delivered', sentAt: '2026-10-24T12:12:00.000Z', error: null },
    hasAccount: true,
    franchise: 'Las Vegas Raiders',
    gamesPlayed: 3,
  }),
  row('coach.bravo@example.com', { hasAccount: true }),
  row('coach.charlie@example.com', {
    welcome: { status: 'failed', sentAt: '2026-10-24T12:12:00.000Z', error: 'Domain not verified' },
  }),
];
const TOTALS = { invited: 3, accounts: 2, played: 1, activeThisWeek: 1 };

function emailsShown(): string[] {
  const body = screen.getAllByRole('rowgroup')[1]!;
  return within(body)
    .getAllByRole('row')
    .map((tr) => within(tr).getAllByRole('cell')[0]!.textContent ?? '');
}

describe('the invites panel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the totals and each invite with its state', () => {
    render(<InvitesScreen rows={ROWS} totals={TOTALS} gameOpen={false} />);

    expect(screen.getByRole('region', { name: 'Resumo' })).toHaveTextContent('Contas criadas2');
    const alpha = screen.getByRole('row', { name: /coach.alpha/ });
    expect(alpha).toHaveTextContent('Luiz');
    expect(alpha).toHaveTextContent('Entregue');
    expect(alpha).toHaveTextContent('Las Vegas Raiders');
    expect(screen.getByRole('row', { name: /coach.charlie/ })).toHaveTextContent('Falhou');
    expect(screen.getByText('Falhou')).toHaveAttribute('title', 'Domain not verified');
    expect(screen.getByText('3 de 3 convidados')).toBeInTheDocument();
  });

  it('narrows the list by search and by filter', async () => {
    const user = userEvent.setup();
    render(<InvitesScreen rows={ROWS} totals={TOTALS} gameOpen={false} />);

    await user.click(screen.getByRole('button', { name: 'Sem conta' }));
    expect(emailsShown()).toEqual(['coach.charlie@example.com']);
    await user.click(screen.getByRole('button', { name: 'Sem jogar' }));
    expect(emailsShown()).toEqual(['coach.bravo@example.com']);
    await user.click(screen.getByRole('button', { name: 'Jogando' }));
    expect(emailsShown()).toEqual(['coach.alpha@example.com']);

    await user.click(screen.getByRole('button', { name: 'Todos' }));
    await user.type(screen.getByRole('searchbox', { name: 'Buscar email' }), 'BRAVO');
    expect(emailsShown()).toEqual(['coach.bravo@example.com']);
    expect(screen.getByText('1 de 3 convidados')).toBeInTheDocument();
  });

  it('resends the welcome email of a row', async () => {
    const user = userEvent.setup();
    resendWelcome.mockResolvedValue({ ok: true, data: { status: 'sent' } });
    render(<InvitesScreen rows={ROWS} totals={TOTALS} gameOpen={false} />);

    const bravo = screen.getByRole('row', { name: /coach.bravo/ });
    await user.click(within(bravo).getByRole('button', { name: 'Reenviar' }));

    expect(resendWelcome).toHaveBeenCalledWith({ email: 'coach.bravo@example.com' });
    expect(await within(bravo).findByRole('status')).toHaveTextContent('Email reenviado.');
  });

  it('revokes only after the confirmation, and says when the open game makes it wait', async () => {
    const user = userEvent.setup();
    revokeInvite.mockResolvedValue({ ok: true, data: { revokedAt: '2026-10-24T13:00:00.000Z' } });
    render(<InvitesScreen rows={ROWS} totals={TOTALS} gameOpen />);

    const bravo = screen.getByRole('row', { name: /coach.bravo/ });
    await user.click(within(bravo).getByRole('button', { name: 'Revogar' }));
    expect(revokeInvite).not.toHaveBeenCalled();
    expect(bravo).toHaveTextContent('só vale quando ele fechar');

    await user.click(within(bravo).getByRole('button', { name: 'Revogar acesso' }));
    expect(revokeInvite).toHaveBeenCalledWith({ email: 'coach.bravo@example.com' });
  });

  it('shows a revoked invite without its controls', () => {
    render(
      <InvitesScreen
        rows={[row('coach.gone@example.com', { revokedAt: '2026-10-24T13:00:00.000Z' })]}
        totals={TOTALS}
        gameOpen={false}
      />
    );

    const gone = screen.getByRole('row', { name: /coach.gone/ });
    expect(gone).toHaveTextContent('Revogado');
    expect(within(gone).queryByRole('button')).toBeNull();
  });
});
