import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GuidedGameReplayCard } from './guidedGameReplayCard';

import { replayGuidedGame } from '@game/server/actions/me/replayGuidedGame';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@game/server/actions/me/replayGuidedGame', () => ({ replayGuidedGame: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const DONE = 'Pronto. As dicas aparecem no seu próximo jogo ao vivo.';
const FAILED = 'Não deu certo. Tente de novo.';

describe('the Help card of the guided first game', () => {
  beforeEach(() => {
    vi.mocked(replayGuidedGame).mockReset();
    vi.mocked(trackEvent).mockReset();
  });

  it('shows its title, description and Rever', () => {
    render(<GuidedGameReplayCard />);

    expect(screen.getByRole('heading', { name: 'Primeira partida guiada' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Quatro dicas rápidas no começo de um jogo ao vivo: o snap, a jogada, o 4th down e a velocidade.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rever' })).toBeEnabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('counts Rever, sets the trail due again and confirms it with Rever disabled', async () => {
    vi.mocked(replayGuidedGame).mockResolvedValue({ ok: true, data: null });
    render(<GuidedGameReplayCard />);

    await userEvent.click(screen.getByRole('button', { name: 'Rever' }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', {
      feature: 'help.guided_game_replay',
    });
    expect(replayGuidedGame).toHaveBeenCalledOnce();
    expect(await screen.findByRole('status')).toHaveTextContent(DONE);
    expect(screen.getByRole('button', { name: 'Rever' })).toBeDisabled();
  });

  it.each([
    {
      failure: 'refused',
      answer: () => Promise.resolve({ ok: false as const, error: 'failed' as const }),
    },
    { failure: 'thrown', answer: () => Promise.reject(new Error('offline')) },
  ])('says so when the request is $failure, and lets Rever try again', async ({ answer }) => {
    vi.mocked(replayGuidedGame).mockImplementation(answer);
    render(<GuidedGameReplayCard />);

    await userEvent.click(screen.getByRole('button', { name: 'Rever' }));

    expect(await screen.findByRole('status')).toHaveTextContent(FAILED);
    const rever = screen.getByRole('button', { name: 'Rever' });
    await waitFor(() => expect(rever).toBeEnabled());
    await userEvent.click(rever);
    expect(replayGuidedGame).toHaveBeenCalledTimes(2);
  });
});
