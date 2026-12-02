import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WorldSwitch } from './worldSwitch';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const switchWorld = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/switchWorld', () => ({
  switchWorld: (input: unknown) => switchWorld(input),
}));

beforeEach(() => {
  switchWorld.mockReset();
  resetNavigation();
});

describe('the world switch', () => {
  it('shows both worlds with the active one pressed', () => {
    render(<WorldSwitch active="league" leagueName="Os Amigos" hasSolo />);

    expect(screen.getByRole('button', { name: 'Liga' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Minha carreira' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('switches to the solo career in one tap and goes to the Central', async () => {
    switchWorld.mockResolvedValue({ ok: true, data: { world: 'solo' } });
    render(<WorldSwitch active="league" leagueName="Os Amigos" hasSolo />);

    fireEvent.click(screen.getByRole('button', { name: 'Minha carreira' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/play/dashboard'));
    expect(switchWorld).toHaveBeenCalledWith({ world: 'solo' });
  });

  it('offers a franchise instead of calling the action when there is no solo career', () => {
    render(<WorldSwitch active="league" leagueName="Os Amigos" hasSolo={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Minha carreira' }));

    expect(switchWorld).not.toHaveBeenCalled();
    expect(screen.getByText(/Você não tem uma carreira própria/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Escolher um time' })).toHaveAttribute(
      'href',
      '/play/franchise'
    );
  });

  it('shows the same empty state when the server says there is none', async () => {
    switchWorld.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Você ainda não tem uma carreira própria.',
      code: 'no_solo_career',
    });
    render(<WorldSwitch active="league" leagueName="Os Amigos" />);

    fireEvent.click(screen.getByRole('button', { name: 'Minha carreira' }));

    expect(await screen.findByRole('link', { name: 'Escolher um time' })).toBeVisible();
  });
});
