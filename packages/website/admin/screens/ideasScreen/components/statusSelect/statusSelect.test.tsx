import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StatusSelect } from './statusSelect';

const setIdeaStatus = vi.fn();
vi.mock('@admin/server/actions/setIdeaStatus', () => ({
  setIdeaStatus: (input: unknown) => setIdeaStatus(input),
}));

const ID = '5c1a0000-0000-4000-8000-0000000000e1';

beforeEach(() => setIdeaStatus.mockReset());

describe('StatusSelect', () => {
  it('offers the four statuses and sends the one chosen', async () => {
    setIdeaStatus.mockResolvedValue({ ok: true, data: null });
    render(<StatusSelect id={ID} status="voting" />);

    const select = screen.getByLabelText('Status no mural');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Em votação',
      'Planejado',
      'Em andamento',
      'Feito',
    ]);

    await userEvent.selectOptions(select, 'planned');

    expect(setIdeaStatus).toHaveBeenCalledWith({ id: ID, status: 'planned' });
  });

  it('shows the refusal and goes back to the stored status', async () => {
    setIdeaStatus.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Só uma ideia aprovada tem status.',
    });
    render(<StatusSelect id={ID} status="voting" />);

    await userEvent.selectOptions(screen.getByLabelText('Status no mural'), 'done');

    expect(await screen.findByRole('alert')).toHaveTextContent('Só uma ideia aprovada tem status.');
    expect(screen.getByLabelText('Status no mural')).toHaveValue('voting');
  });
});
