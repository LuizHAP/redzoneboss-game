import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RemoveMemberAction } from './removeMemberAction';

import { GROUP_ID, makeGroupRow } from '@game/__tests__/mocks/groupPage';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const removeGroupMember = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/removeGroupMember', () => ({
  removeGroupMember: (input: unknown) => removeGroupMember(input),
}));

const MEMBER = makeGroupRow({ username: 'tiago_punt', memberId: 'member-1' });

beforeEach(() => {
  removeGroupMember.mockReset();
  resetNavigation();
});

describe('RemoveMemberAction', () => {
  it('asks to remove the member by name, with what removing does', () => {
    render(<RemoveMemberAction groupId={GROUP_ID} member={MEMBER} onDone={vi.fn()} />);

    expect(screen.getByRole('alertdialog')).toHaveTextContent('Remover tiago_punt do grupo?');
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Ele sai das três abas do ranking agora e perde o acesso ao código. Pode entrar de novo com o código, se houver vaga.'
    );
  });

  it('calls the action once on Remover, refreshes the page and closes', async () => {
    removeGroupMember.mockResolvedValue({ ok: true, data: { memberCount: 7 } });
    const onDone = vi.fn();
    render(<RemoveMemberAction groupId={GROUP_ID} member={MEMBER} onDone={onDone} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(removeGroupMember).toHaveBeenCalledTimes(1);
    expect(removeGroupMember).toHaveBeenCalledWith({ groupId: GROUP_ID, memberId: 'member-1' });
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it('closes on Cancelar without calling the action', () => {
    const onDone = vi.fn();
    render(<RemoveMemberAction groupId={GROUP_ID} member={MEMBER} onDone={onDone} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(removeGroupMember).not.toHaveBeenCalled();
  });

  it('shows the refusal text and stays open', async () => {
    removeGroupMember.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      code: 'not_owner',
      message: 'Só o dono do grupo pode fazer isso.',
    });
    const onDone = vi.fn();
    render(<RemoveMemberAction groupId={GROUP_ID} member={MEMBER} onDone={onDone} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Só o dono do grupo pode fazer isso.'
    );
    expect(onDone).not.toHaveBeenCalled();
  });
});
