import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LeaveGroupAction } from './leaveGroupAction';

import { GROUP_ID } from '@game/__tests__/mocks/groupPage';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const leaveGroup = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/leaveGroup', () => ({
  leaveGroup: (input: unknown) => leaveGroup(input),
}));

const BASE =
  'Você sai das três abas do ranking agora e mantém seus pontos e sua conta. Pode entrar de novo com o código, se houver vaga.';

beforeEach(() => {
  leaveGroup.mockReset();
  resetNavigation();
});

function open(props: { owner: boolean; lastMember: boolean }) {
  render(<LeaveGroupAction groupId={GROUP_ID} {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Sair do grupo' }));
  return screen.getByRole('alertdialog');
}

describe('LeaveGroupAction', () => {
  it('opens a confirmation with what leaving does', () => {
    const dialog = open({ owner: false, lastMember: false });

    expect(dialog).toHaveTextContent('Sair do grupo?');
    expect(dialog).toHaveTextContent(BASE);
    expect(dialog).not.toHaveTextContent('vira o dono');
  });

  it('tells the owner who takes the seat', () => {
    expect(open({ owner: true, lastMember: false })).toHaveTextContent(
      'Se o dono sair, quem entrou primeiro vira o dono.'
    );
  });

  it('tells the last member the group ends', () => {
    const dialog = open({ owner: true, lastMember: true });

    expect(dialog).toHaveTextContent('o grupo acaba');
    expect(dialog).not.toHaveTextContent('Pode entrar de novo');
  });

  it('calls the action once on Sair and goes to the groups', async () => {
    leaveGroup.mockResolvedValue({ ok: true, data: { groupDeleted: false } });
    open({ owner: false, lastMember: false });

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/play/groups'));
    expect(leaveGroup).toHaveBeenCalledTimes(1);
    expect(leaveGroup).toHaveBeenCalledWith({ groupId: GROUP_ID });
  });

  it('closes on Cancelar without calling the action', () => {
    open({ owner: false, lastMember: false });

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(leaveGroup).not.toHaveBeenCalled();
  });

  it('shows the refusal text and stays', async () => {
    leaveGroup.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      code: 'not_found',
      message: 'Grupo não encontrado.',
    });
    open({ owner: false, lastMember: false });

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Grupo não encontrado.');
    expect(router.push).not.toHaveBeenCalled();
  });
});
