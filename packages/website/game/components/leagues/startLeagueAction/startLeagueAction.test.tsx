import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StartLeagueAction } from './startLeagueAction';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const startLeague = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/startLeague', () => ({
  startLeague: (input: unknown) => startLeague(input),
}));

beforeEach(() => {
  startLeague.mockReset();
  resetNavigation();
});

describe('the start league action', () => {
  it('is disabled under 2 humans, with the reason', () => {
    render(<StartLeagueAction groupId="g" humans={1} />);

    expect(screen.getByRole('button', { name: 'Começar liga' })).toBeDisabled();
    expect(screen.getByText('Faltam técnicos: é preciso pelo menos 2 com clube.')).toBeVisible();
  });

  it('starts the league and refreshes with 2 humans', async () => {
    startLeague.mockResolvedValue({ ok: true, data: { week: 1, deadlineAt: 'x' } });
    render(<StartLeagueAction groupId="g" humans={2} />);

    fireEvent.click(screen.getByRole('button', { name: 'Começar liga' }));

    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(startLeague).toHaveBeenCalledWith({ groupId: 'g' });
  });

  it("shows a refusal's text", async () => {
    startLeague.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'A liga já começou.',
    });
    render(<StartLeagueAction groupId="g" humans={2} />);

    fireEvent.click(screen.getByRole('button', { name: 'Começar liga' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A liga já começou.');
  });
});
