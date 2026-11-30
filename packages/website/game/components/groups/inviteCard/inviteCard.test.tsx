import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { InviteCard } from './inviteCard';

import { GROUP_ID } from '@game/__tests__/mocks/groupPage';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/groups/rotateGroupCode', () => ({ rotateGroupCode: vi.fn() }));

describe('InviteCard', () => {
  it('shows the code and the invite link on this address, each with Copiar', () => {
    render(<InviteCard groupId={GROUP_ID} code="K7M4QX9P" owner={false} />);

    expect(screen.getByText('Convite')).toBeInTheDocument();
    expect(screen.getByLabelText('Código')).toHaveValue('K7M4QX9P');
    expect(screen.getByLabelText('Link do convite')).toHaveValue(
      `${window.location.origin}/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=${GROUP_ID}`
    );
    expect(screen.getAllByRole('button', { name: 'Copiar' })).toHaveLength(2);
  });

  it('offers no Trocar código to a member', () => {
    render(<InviteCard groupId={GROUP_ID} code="K7M4QX9P" owner={false} />);

    expect(screen.queryByRole('button', { name: 'Trocar código' })).not.toBeInTheDocument();
  });

  it('offers the owner Trocar código', () => {
    render(<InviteCard groupId={GROUP_ID} code="K7M4QX9P" owner />);

    expect(screen.getByRole('button', { name: 'Trocar código' })).toBeInTheDocument();
  });
});
