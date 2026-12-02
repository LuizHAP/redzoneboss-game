import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClubPicker } from './clubPicker';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const takeClub = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/takeClub', () => ({
  takeClub: (input: unknown) => takeClub(input),
}));

const CLUBS = Array.from({ length: 32 }, (_, index) => ({
  teamId: `team-${index}`,
  name: `Clube ${index}`,
  heldBy: index === 0 ? 'ana_blitz' : null,
}));

beforeEach(() => {
  takeClub.mockReset();
  resetNavigation();
});

describe('the club picker', () => {
  it('lists 32 clubs and disables the taken one with its holder', () => {
    render(<ClubPicker groupId="g-1" clubs={CLUBS} />);

    expect(screen.getAllByRole('button')).toHaveLength(32);
    expect(screen.getByRole('button', { name: /Clube 0/ })).toBeDisabled();
    expect(screen.getByText('Técnico: ana_blitz')).toBeVisible();
    expect(screen.getByRole('button', { name: /Clube 1$/ })).toBeEnabled();
  });

  it('takes a club and refreshes', async () => {
    takeClub.mockResolvedValue({ ok: true, data: { leagueStatus: 'lobby' } });
    render(<ClubPicker groupId="g-1" clubs={CLUBS} />);

    fireEvent.click(screen.getByRole('button', { name: /Clube 1$/ }));

    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(takeClub).toHaveBeenCalledWith({ groupId: 'g-1', teamId: 'team-1' });
  });

  it('shows the refusal text and refreshes when the club was taken meanwhile', async () => {
    takeClub.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Este clube já tem técnico. Escolha outro.',
      code: 'club_taken',
    });
    render(<ClubPicker groupId="g-1" clubs={CLUBS} />);

    fireEvent.click(screen.getByRole('button', { name: /Clube 1$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este clube já tem técnico.');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('renders a username that looks like markup as text', () => {
    const clubs = [{ teamId: 't', name: 'Clube', heldBy: '<img src=x onerror=alert(1)>' }];
    const { container } = render(<ClubPicker groupId="g-1" clubs={clubs} />);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Técnico: <img src=x onerror=alert(1)>')).toBeVisible();
  });
});
