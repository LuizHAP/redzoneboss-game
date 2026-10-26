import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { PlayoffBracket } from './playoffBracket';

import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';

const generatePlayoffs = vi.fn();
vi.mock('@game/server/actions/season/generatePlayoffs', () => ({
  generatePlayoffs: (input: unknown) => generatePlayoffs(input),
}));

const emptyBracket = {
  wildCard: [],
  divisional: [],
  conference: [],
  superBowl: [],
  seeds: {},
  byes: [],
};
const noSeeding = { afc: [], nfc: [] };

function renderBracket(seasonId?: string, bracket = emptyBracket) {
  return render(
    <PlayoffBracket
      seeding={noSeeding}
      bracket={bracket}
      {...(seasonId !== undefined ? { seasonId } : {})}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  generatePlayoffs.mockResolvedValue({ ok: true, data: { playoffGamesGenerated: 6 } });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('generate playoffs button', () => {
  it('is offered while no playoff games exist', () => {
    renderBracket('season-1');

    expect(screen.getByRole('button', { name: /Generate Playoff Bracket/i })).toBeInTheDocument();
  });

  it('is not offered without a seasonId', () => {
    renderBracket();

    expect(screen.getByTestId('playoff-bracket')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Generate Playoff Bracket/i })
    ).not.toBeInTheDocument();
  });

  it('is not offered in production, where the action is refused', () => {
    vi.stubEnv('NODE_ENV', 'production');

    renderBracket('season-1');

    expect(
      screen.queryByRole('button', { name: /Generate Playoff Bracket/i })
    ).not.toBeInTheDocument();
  });

  it('sends the seasonId to the action when clicked', async () => {
    const user = userEvent.setup();
    renderBracket('season-42');

    await user.click(screen.getByRole('button', { name: /Generate Playoff Bracket/i }));

    await waitFor(() => expect(generatePlayoffs).toHaveBeenCalledWith({ seasonId: 'season-42' }));
  });

  it('shows the rounds the page read once games exist, without the button', () => {
    const game = scheduleGame(
      'game-1',
      scheduleTeam('t1', 'Packers'),
      scheduleTeam('t2', 'Bears'),
      18
    );

    renderBracket('season-1', { ...emptyBracket, wildCard: [game] } as typeof emptyBracket);

    expect(screen.getByTestId('bracket-grid')).toBeInTheDocument();
    expect(screen.getByText('NFC Wild Card')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Generate Playoff Bracket/i })
    ).not.toBeInTheDocument();
  });

  it('surfaces an error and keeps the button when the action refuses', async () => {
    generatePlayoffs.mockResolvedValue({ ok: false, error: 'not_allowed' });
    const user = userEvent.setup();
    renderBracket('season-1');

    await user.click(screen.getByRole('button', { name: /Generate Playoff Bracket/i }));

    expect(await screen.findByText('Failed to generate playoff bracket')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate Playoff Bracket/i })).toBeInTheDocument();
  });

  it('does not throw out of the click handler when the action fails', async () => {
    generatePlayoffs.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    renderBracket('season-1');

    await expect(
      user.click(screen.getByRole('button', { name: /Generate Playoff Bracket/i }))
    ).resolves.not.toThrow();
  });
});
