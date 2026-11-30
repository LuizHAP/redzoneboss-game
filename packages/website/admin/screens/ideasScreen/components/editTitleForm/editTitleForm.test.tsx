import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EditTitleForm } from './editTitleForm';

const editIdeaTitle = vi.fn();
vi.mock('@admin/server/actions/editIdeaTitle', () => ({
  editIdeaTitle: (input: unknown) => editIdeaTitle(input),
}));

const ID = '5c1a0000-0000-4000-8000-0000000000e1';

beforeEach(() => editIdeaTitle.mockReset());

describe('EditTitleForm', () => {
  it('starts from the current title with its counter and saves the new one', async () => {
    editIdeaTitle.mockResolvedValue({ ok: true, data: null });
    const onDone = vi.fn();
    render(<EditTitleForm id={ID} title="narração por voz!!!" onDone={onDone} />);
    const field = screen.getByLabelText('Título');
    expect(field).toHaveValue('narração por voz!!!');
    expect(screen.getByText('61 restantes')).toBeInTheDocument();

    await userEvent.clear(field);
    await userEvent.type(field, 'Narração por voz');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar título' }));

    expect(editIdeaTitle).toHaveBeenCalledWith({ id: ID, title: 'Narração por voz' });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it('refuses a short title without calling the action', async () => {
    render(<EditTitleForm id={ID} title="Título" onDone={vi.fn()} />);

    await userEvent.clear(screen.getByLabelText('Título'));
    await userEvent.type(screen.getByLabelText('Título'), 'ab');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar título' }));

    expect(screen.getByText('Escreva um título de 3 a 80 caracteres.')).toBeInTheDocument();
    expect(editIdeaTitle).not.toHaveBeenCalled();
  });
});
