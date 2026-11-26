import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { PlayoffBracket } from './playoffBracket';

import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';
import { DevelopmentToolsProvider } from '@game/lib/developmentToolsProvider';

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

function AsAdmin({ children }: { children: ReactNode }) {
  return (
    <DevelopmentToolsProvider isAdmin username="coach">
      {children}
    </DevelopmentToolsProvider>
  );
}

function renderBracket(seasonId?: string, bracket = emptyBracket, isAdmin = true) {
  return render(
    <PlayoffBracket
      seeding={noSeeding}
      bracket={bracket}
      {...(seasonId !== undefined ? { seasonId } : {})}
    />,
    { wrapper: isAdmin ? AsAdmin : undefined }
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

  it('is not offered to a player who is not an admin', () => {
    renderBracket('season-1', emptyBracket, false);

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

describe('seeds', () => {
  const seeded = (teamId: string, abbreviation: string, seed: number) =>
    ({
      teamId,
      teamName: abbreviation,
      teamCity: 'City',
      abbreviation,
      conference: 'NFC',
      division: 'North',
      primaryColor: '#203731',
      secondaryColor: '#FFB612',
      logoUrl: null,
      stadiumId: 'stadium-1',
      wins: 12,
      losses: 5,
      ties: 0,
      pointsFor: 400,
      pointsAgainst: 300,
      seed,
      type: seed <= 4 ? 'division_winner' : 'wild_card',
    }) as const;

  it("shows each conference's seeds above the bracket, with the player's team marked", () => {
    const game = scheduleGame('game-1', scheduleTeam('t1', 'GB'), scheduleTeam('t2', 'CHI'), 18);

    render(
      <PlayoffBracket
        seeding={{
          afc: [seeded('t3', 'PIT', 1)],
          nfc: [seeded('t1', 'GB', 1), seeded('t2', 'CHI', 2)],
        }}
        bracket={{ ...emptyBracket, wildCard: [game] } as typeof emptyBracket}
        userTeamId="t1"
      />
    );

    expect(screen.getByText('AFC seeds')).toBeInTheDocument();
    const nfc = screen.getByText('NFC seeds').closest('.overflow-hidden') as HTMLElement;
    const own = within(nfc).getByText('City GB').closest('li') as HTMLElement;
    expect(own).toHaveAttribute('aria-current', 'true');
    expect(within(own).getByText('You')).toBeInTheDocument();
    expect(within(own).getByText('12-5-0')).toBeInTheDocument();
    expect(screen.getByTestId('bracket-grid')).toBeInTheDocument();
  });
});
