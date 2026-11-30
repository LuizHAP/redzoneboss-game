import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CreateGroupScreen } from './createGroupScreen';

import { gamePaths } from '@game/navigation/gamePaths';

const createGroup = vi.fn();
vi.mock('@game/server/actions/groups/createGroup', () => ({
  createGroup: (input: unknown) => createGroup(input),
}));

const CREATED = {
  id: '2f8c1d7e-0000-4000-8000-000000000001',
  name: 'Os Cornetas',
  code: 'K7M4QX9P',
  groupsOfAccount: 1,
};

beforeEach(() => {
  createGroup.mockReset();
});

function typeName(name: string) {
  fireEvent.change(screen.getByLabelText('Nome do grupo'), { target: { value: name } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Criar grupo' }));
}

describe('the create group screen', () => {
  it('shows the name field, its helper line and the username that will be shown', () => {
    render(<CreateGroupScreen username="lpansarini" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Criar grupo' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do grupo')).toBeInTheDocument();
    expect(
      screen.getByText('De 3 a 30 caracteres. Os membros veem o nome do grupo.')
    ).toBeInTheDocument();
    expect(screen.getByText('lpansarini').tagName).toBe('STRONG');
    expect(
      screen.getByText(/aparece\s+para os membros. Seu e-mail nunca aparece./)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
  });

  it('shows the name message and does not call the action for a name under 3 characters', () => {
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('ab');
    submit();

    expect(screen.getByRole('alert')).toHaveTextContent('O nome deve ter de 3 a 30 caracteres.');
    expect(createGroup).not.toHaveBeenCalled();
  });

  it('shows the group, its code and its link with Copiar, and a way to open it, on success', async () => {
    createGroup.mockResolvedValue({ ok: true, data: CREATED });
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('Os Cornetas');
    submit();

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Os Cornetas' })
    ).toBeInTheDocument();
    expect(createGroup).toHaveBeenCalledWith({ name: 'Os Cornetas' });
    expect(screen.getByText('Dono')).toBeInTheDocument();
    expect(screen.getByLabelText('Código do grupo')).toHaveValue('K7M4QX9P');
    expect(screen.getByLabelText('Link do convite')).toHaveValue(
      `${window.location.origin}/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=${CREATED.id}`
    );
    expect(screen.getAllByRole('button', { name: 'Copiar' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Abrir o grupo' })).toHaveAttribute(
      'href',
      gamePaths.group(CREATED.id)
    );
  });

  it('shows a refusal in an alert', async () => {
    createGroup.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.',
      code: 'group_limit',
    });
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('Quarto');
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.'
    );
    expect(screen.getByRole('link', { name: 'Ver meus grupos' })).toBeInTheDocument();
  });

  it('also offers to choose a username when it is not chosen', async () => {
    createGroup.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message:
        'Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.',
      code: 'username_not_chosen',
    });
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('Os Cornetas');
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Escolha seu nome de usuário');
    expect(screen.getByRole('link', { name: 'Escolher nome de usuário' })).toHaveAttribute(
      'href',
      expect.stringContaining(gamePaths.username)
    );
  });

  it('says it could not finish when the action fails without a message', async () => {
    createGroup.mockResolvedValue({ ok: false, error: 'failed' });
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('Os Cornetas');
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível concluir. Tente de novo.'
    );
  });

  it('disables the button while sending, and the field and button once the group exists', async () => {
    let finish: (value: unknown) => void = () => {};
    createGroup.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<CreateGroupScreen username="lpansarini" />);

    typeName('Os Cornetas');
    submit();

    expect(screen.getByRole('button', { name: 'Criar grupo' })).toBeDisabled();
    finish({ ok: true, data: CREATED });
    await waitFor(() => expect(screen.getByLabelText('Código do grupo')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Criar grupo' })).toBeDisabled();
    expect(screen.getByLabelText('Nome do grupo')).toBeDisabled();
  });
});
