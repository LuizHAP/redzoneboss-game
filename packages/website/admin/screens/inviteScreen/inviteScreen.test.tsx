import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InviteScreen } from './inviteScreen';

const inviteEmails = vi.fn();
vi.mock('@admin/server/actions/inviteEmails', () => ({
  inviteEmails: (input: unknown) => inviteEmails(input),
}));

const KNOWN: [string, 'active' | 'revoked'][] = [
  ['coach.alpha@example.com', 'active'],
  ['coach.gone@example.com', 'revoked'],
];

describe('inviting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reviews the paste before anything is stored', async () => {
    const user = userEvent.setup();
    render(<InviteScreen known={KNOWN} />);

    await user.type(
      screen.getByLabelText('Um por linha, ou separados por vírgula'),
      'coach.golf@example.com, Coach.Alpha@example.com coach.gone@example.com coach.juliet@example'
    );

    expect(screen.getByText('1 novo')).toBeInTheDocument();
    expect(screen.getByText('1 volta a ter acesso')).toBeInTheDocument();
    expect(screen.getByText('1 já convidado')).toBeInTheDocument();
    expect(screen.getByText('1 inválido')).toBeInTheDocument();
    expect(screen.getByText(/Vai para 2 pessoas, um email para cada/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Convidar 2 e enviar' })).toBeEnabled();
    expect(inviteEmails).not.toHaveBeenCalled();
  });

  it('cannot confirm a paste with nobody new', async () => {
    const user = userEvent.setup();
    render(<InviteScreen known={KNOWN} />);

    await user.type(screen.getByRole('textbox'), 'coach.alpha@example.com nope');

    expect(screen.getByRole('button', { name: 'Convidar 0 e enviar' })).toBeDisabled();
  });

  it('confirms the paste and says what happened', async () => {
    const user = userEvent.setup();
    inviteEmails.mockResolvedValue({
      ok: true,
      data: {
        invited: ['coach.golf@example.com'],
        restored: [],
        alreadyInvited: ['coach.alpha@example.com'],
        invalid: [],
        failed: [],
      },
    });
    render(<InviteScreen known={KNOWN} />);

    await user.type(screen.getByRole('textbox'), 'coach.golf@example.com coach.alpha@example.com');
    await user.click(screen.getByRole('button', { name: 'Convidar 1 e enviar' }));

    expect(inviteEmails).toHaveBeenCalledWith({
      text: 'coach.golf@example.com coach.alpha@example.com',
    });
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('1 convite enviado.');
    expect(status).toHaveTextContent('Já tinham convite: coach.alpha@example.com');
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it("shows the server's refusal", async () => {
    const user = userEvent.setup();
    inviteEmails.mockResolvedValue({
      ok: false,
      error: 'invalid_input',
      message: 'Cole no máximo 100 emails por vez.',
    });
    render(<InviteScreen known={KNOWN} />);

    await user.type(screen.getByRole('textbox'), 'coach.golf@example.com');
    await user.click(screen.getByRole('button', { name: 'Convidar 1 e enviar' }));

    expect(await screen.findByText('Cole no máximo 100 emails por vez.')).toBeInTheDocument();
  });
});
