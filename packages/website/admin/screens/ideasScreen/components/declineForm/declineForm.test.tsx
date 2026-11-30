import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DeclineForm } from './declineForm';

const declineIdea = vi.fn();
vi.mock('@admin/server/actions/declineIdea', () => ({
  declineIdea: (input: unknown) => declineIdea(input),
}));

const ID = '5c1a0000-0000-4000-8000-0000000000e1';

beforeEach(() => declineIdea.mockReset());

describe('DeclineForm', () => {
  it('asks for the reason and calls no action while it is empty', async () => {
    render(<DeclineForm id={ID} onDone={vi.fn()} />);
    expect(screen.getByText('200 restantes')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recusa' }));

    expect(screen.getByText('Escreva o motivo da recusa.')).toBeInTheDocument();
    expect(declineIdea).not.toHaveBeenCalled();
  });

  it('declines with the reason and closes', async () => {
    declineIdea.mockResolvedValue({ ok: true, data: null });
    const onDone = vi.fn();
    render(<DeclineForm id={ID} onDone={onDone} />);

    await userEvent.type(screen.getByLabelText('Motivo da recusa'), 'Duplicada');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recusa' }));

    expect(declineIdea).toHaveBeenCalledWith({ id: ID, reason: 'Duplicada' });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it('shows the refusal of the action and stays open', async () => {
    declineIdea.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Só uma ideia pendente ou aprovada pode ser recusada.',
    });
    const onDone = vi.fn();
    render(<DeclineForm id={ID} onDone={onDone} />);

    await userEvent.type(screen.getByLabelText('Motivo da recusa'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recusa' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Só uma ideia pendente ou aprovada pode ser recusada.'
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it('cancels with no call', async () => {
    const onDone = vi.fn();
    render(<DeclineForm id={ID} onDone={onDone} />);

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onDone).toHaveBeenCalled();
    expect(declineIdea).not.toHaveBeenCalled();
  });
});
