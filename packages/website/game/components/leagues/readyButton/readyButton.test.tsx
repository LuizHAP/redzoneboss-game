import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReadyButton } from './readyButton';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

const setReady = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/setReady', () => ({
  setReady: (input: unknown) => setReady(input),
}));

const props = {
  groupId: 'g',
  week: 3,
  ready: false,
  gameState: 'unplayed' as const,
  againstHuman: false,
};

beforeEach(() => {
  setReady.mockReset();
  resetNavigation();
});

describe('the ready button', () => {
  it('asks the confirmation before the AI plays an unplayed game, and sends it on confirming', async () => {
    setReady.mockResolvedValue({ ok: true, data: { ready: true, closed: false } });
    render(<ReadyButton {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));

    expect(screen.getByText('Seu jogo será jogado pela IA. Marcar como pronto?')).toBeVisible();
    expect(setReady).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(setReady).toHaveBeenCalledWith({
      groupId: 'g',
      week: 3,
      ready: true,
      confirmPlay: true,
    });
  });

  it('says the AI plays for both when the game is against another human', () => {
    render(<ReadyButton {...props} againstHuman />);

    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));

    expect(
      screen.getByText(
        'O jogo contra outro técnico será jogado pela IA, para os dois. Marcar como pronto?'
      )
    ).toBeVisible();
  });

  it('marks ready at once when the game is final', async () => {
    setReady.mockResolvedValue({ ok: true, data: { ready: true, closed: false } });
    render(<ReadyButton {...props} gameState="final" />);

    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));

    await waitFor(() => expect(setReady).toHaveBeenCalled());
    expect(setReady).toHaveBeenCalledWith({
      groupId: 'g',
      week: 3,
      ready: true,
      confirmPlay: false,
    });
  });

  it('offers "Desfazer" once ready and clears the flag', async () => {
    setReady.mockResolvedValue({ ok: true, data: { ready: false, closed: false } });
    render(<ReadyButton {...props} ready gameState="final" />);

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));

    await waitFor(() => expect(setReady).toHaveBeenCalled());
    expect(setReady).toHaveBeenCalledWith({
      groupId: 'g',
      week: 3,
      ready: false,
      confirmPlay: false,
    });
  });

  it('reloads the screen when the week already closed', async () => {
    setReady.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'A semana já fechou.',
      code: 'week_closed',
    });
    render(<ReadyButton {...props} gameState="final" />);

    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A semana já fechou.');
    expect(router.refresh).toHaveBeenCalled();
  });
});
