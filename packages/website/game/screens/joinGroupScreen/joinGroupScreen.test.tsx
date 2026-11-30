import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JoinGroupScreen } from './joinGroupScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { gamePaths } from '@game/navigation/gamePaths';

const joinGroup = vi.fn();
vi.mock('@game/server/actions/groups/joinGroup', () => ({
  joinGroup: (input: unknown) => joinGroup(input),
}));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const GROUP_ID = '2f8c1d7e-0000-4000-8000-000000000001';
const refusal = (code: string, message: string) => ({
  ok: false,
  error: 'not_allowed',
  message,
  code,
});

beforeEach(() => {
  joinGroup.mockReset();
  resetNavigation();
});

const field = () => screen.getByLabelText<HTMLInputElement>('Código do grupo');

function enter(code: string) {
  fireEvent.change(field(), { target: { value: code } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar no grupo' }));
}

describe('the join group screen', () => {
  it('shows a monospace field of 8 characters in upper case, filled from the address', () => {
    render(<JoinGroupScreen initialCode="H3TWR8NB" lockedMinutes={null} fromLink={false} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Entrar com código' })
    ).toBeInTheDocument();
    expect(field()).toHaveValue('H3TWR8NB');
    expect(field()).toHaveAttribute('maxlength', '8');
    expect(field().className).toContain('font-mono');
    expect(
      screen.getByText('8 caracteres. Maiúsculas e minúsculas valem igual.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Ao entrar, seu nome de usuário e seus pontos aparecem para os membros do grupo.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
  });

  it('shows what is typed in upper case', () => {
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    fireEvent.change(field(), { target: { value: 'k7m4qx9p' } });

    expect(field()).toHaveValue('K7M4QX9P');
  });

  it('opens the group after joining', async () => {
    joinGroup.mockResolvedValue({
      ok: true,
      data: { groupId: GROUP_ID, memberCount: 3, alreadyMember: false },
    });
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('k7m4qx9p');

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(gamePaths.group(GROUP_ID)));
    expect(joinGroup).toHaveBeenCalledWith({ code: 'K7M4QX9P', via: 'code' });
  });

  it('joins via link when the page was opened from an invite link', async () => {
    joinGroup.mockResolvedValue({
      ok: true,
      data: { groupId: GROUP_ID, memberCount: 3, alreadyMember: false },
    });
    render(<JoinGroupScreen initialCode="K7M4QX9P" lockedMinutes={null} fromLink />);

    fireEvent.click(screen.getByRole('button', { name: 'Entrar no grupo' }));

    await waitFor(() => expect(joinGroup).toHaveBeenCalledWith({ code: 'K7M4QX9P', via: 'link' }));
  });

  it.each([
    ['wrong_code', 'Código não encontrado. Confira com quem te convidou.'],
    ['group_full', 'Este grupo está cheio (20 de 20).'],
  ])('shows the text of %s in an alert', async (code, message) => {
    joinGroup.mockResolvedValue(refusal(code, message));
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('H3TWR8NA');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(
      screen.queryByRole('link', { name: /Ver meus grupos|Abrir o grupo|Escolher/ })
    ).toBeNull();
  });

  it('says it could not finish, without an action, when the action fails', async () => {
    joinGroup.mockResolvedValue({ ok: false, error: 'failed' });
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('K7M4QX9P');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível concluir. Tente de novo.'
    );
  });

  it('offers Ver meus grupos when the player is in 3 groups', async () => {
    joinGroup.mockResolvedValue(
      refusal('group_limit', 'Você já está em 3 grupos. Saia de um para criar ou entrar em outro.')
    );
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('K7M4QX9P');

    expect(await screen.findByRole('alert')).toHaveTextContent('Você já está em 3 grupos.');
    expect(screen.getByRole('link', { name: 'Ver meus grupos' })).toHaveAttribute(
      'href',
      gamePaths.groups
    );
  });

  it('offers to choose a username when it is not chosen, coming back to the code', async () => {
    joinGroup.mockResolvedValue(
      refusal(
        'username_not_chosen',
        'Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.'
      )
    );
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('K7M4QX9P');

    expect(await screen.findByRole('alert')).toHaveTextContent('Escolha seu nome de usuário');
    expect(screen.getByRole('link', { name: 'Escolher nome de usuário' })).toHaveAttribute(
      'href',
      '/play/username?returnUrl=%2Fplay%2Fgroups%2Fjoin%3Fcode%3DK7M4QX9P'
    );
  });

  it('says the player is already in the group, with a way to open it, and does not navigate', async () => {
    joinGroup.mockResolvedValue({
      ok: true,
      data: { groupId: GROUP_ID, memberCount: 3, alreadyMember: true },
    });
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('K7M4QX9P');

    expect(await screen.findByText('Você já está neste grupo.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir o grupo' })).toHaveAttribute(
      'href',
      gamePaths.group(GROUP_ID)
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('is locked from the page: field and button disabled, with the minutes', () => {
    render(<JoinGroupScreen initialCode="H3TWR8NB" lockedMinutes={12} fromLink={false} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Tente de novo em 12 minutos.'
    );
    expect(field()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Entrar no grupo' })).toBeDisabled();
  });

  it('locks after a locked answer', async () => {
    joinGroup.mockResolvedValue(
      refusal('locked', 'Muitas tentativas. Tente de novo em 15 minutos.')
    );
    render(<JoinGroupScreen initialCode="" lockedMinutes={null} fromLink={false} />);

    enter('H3TWR8NB');

    expect(await screen.findByRole('alert')).toHaveTextContent('em 15 minutos');
    expect(field()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Entrar no grupo' })).toBeDisabled();
  });

  it('disables the button while sending', async () => {
    let finish: (value: unknown) => void = () => {};
    joinGroup.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<JoinGroupScreen initialCode="K7M4QX9P" lockedMinutes={null} fromLink={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Entrar no grupo' }));

    expect(screen.getByRole('button', { name: 'Entrar no grupo' })).toBeDisabled();
    finish(refusal('wrong_code', 'Código não encontrado. Confira com quem te convidou.'));
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Entrar no grupo' })).toBeEnabled();
  });
});
