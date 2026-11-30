import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RotateCodeAction } from './rotateCodeAction';

import { GROUP_ID } from '@game/__tests__/mocks/groupPage';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const rotateGroupCode = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/rotateGroupCode', () => ({
  rotateGroupCode: (input: unknown) => rotateGroupCode(input),
}));

beforeEach(() => {
  rotateGroupCode.mockReset();
  resetNavigation();
});

describe('RotateCodeAction', () => {
  it('opens its confirmation on Trocar código and closes it on Cancelar', () => {
    render(<RotateCodeAction groupId={GROUP_ID} />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trocar código' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Trocar o código do grupo?');
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'O código e o link atuais param de funcionar na hora. Os membros continuam no grupo.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(rotateGroupCode).not.toHaveBeenCalled();
  });

  it('calls the action once, shows the success message with the new code and refreshes', async () => {
    rotateGroupCode.mockResolvedValue({ ok: true, data: { code: 'R5NXC2HK' } });
    render(<RotateCodeAction groupId={GROUP_ID} />);

    fireEvent.click(screen.getByRole('button', { name: 'Trocar código' }));
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Trocar código' })
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Código trocado. O código antigo não vale mais. Novo código: R5NXC2HK'
    );
    expect(rotateGroupCode).toHaveBeenCalledTimes(1);
    expect(rotateGroupCode).toHaveBeenCalledWith({ groupId: GROUP_ID });
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('shows the refusal text', async () => {
    rotateGroupCode.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      code: 'not_owner',
      message: 'Só o dono do grupo pode fazer isso.',
    });
    render(<RotateCodeAction groupId={GROUP_ID} />);

    fireEvent.click(screen.getByRole('button', { name: 'Trocar código' }));
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Trocar código' })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Só o dono do grupo pode fazer isso.'
    );
  });
});
