import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';
import { DevelopmentToolsProvider } from '@game/lib/developmentToolsProvider';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: { id: 'team-gb' },
  isLoading: false,
  clearFranchise: vi.fn(),
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const createSeason = vi.fn();
const resetSeason = vi.fn();
vi.mock('@game/server/actions/season/createSeason', () => ({ createSeason: () => createSeason() }));
vi.mock('@game/server/actions/season/resetSeason', () => ({ resetSeason: () => resetSeason() }));

const RESET_CONFIRMATION =
  'Are you sure you want to reset the season? This will delete all games and team stats. This action cannot be undone.';

function renderHq(snapshot: HubSnapshot | null | undefined, isAdmin = true) {
  return render(
    <DevelopmentToolsProvider isAdmin={isAdmin}>
      <CareerProvider>
        {snapshot !== undefined && <CareerHub snapshot={snapshot} />}
        <DashboardScreen />
      </CareerProvider>
    </DevelopmentToolsProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  setPathname('/play/dashboard');
  franchise.clearFranchise.mockResolvedValue(undefined);
  createSeason.mockResolvedValue({ ok: true, data: { seasonId: 'season-new' } });
  resetSeason.mockResolvedValue({ ok: true, data: { seasonId: 's', gamesGenerated: 272 } });
  vi.stubGlobal(
    'confirm',
    vi.fn(() => true)
  );
  vi.stubGlobal('alert', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('HQ page states', () => {
  it('shows a placeholder of the layout until the page hands it the hub', () => {
    renderHq(undefined);

    expect(screen.getByTestId('hq-skeleton')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change Team/ })).not.toBeInTheDocument();
  });

  it('explains a failed read and reads the page again on Try again', async () => {
    const user = userEvent.setup();
    renderHq(null);

    expect(await screen.findByText("Couldn't load your franchise")).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it('starts a season through the action, then reads the page again', async () => {
    const user = userEvent.setup();
    renderHq(makeHubSnapshot({ season: null, weekCard: null }));

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start season' }));

    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(createSeason).toHaveBeenCalledOnce();
  });

  it('says no games are left, with the final record and a link to the schedule', async () => {
    renderHq(
      makeHubSnapshot({
        weekCard: {
          state: 'noGames',
          game: null,
          nextGame: null,
          strength: null,
          offWeek: null,
          advance: null,
        },
      })
    );

    const card = await screen.findByTestId('week-game-card');
    expect(within(card).getByText('Regular season complete')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'View schedule' })).toHaveAttribute(
      'href',
      '/play/schedule'
    );
  });
});

describe('development tools', () => {
  it('clears the team and opens the franchise selection on Change Team', async () => {
    const user = userEvent.setup();
    renderHq(makeHubSnapshot());

    await user.click(await screen.findByRole('button', { name: /Change Team/ }));

    await waitFor(() => expect(franchise.clearFranchise).toHaveBeenCalledTimes(1));
    expect(router.push).toHaveBeenCalledWith('/play/franchise?change=true');
  });

  it.each([
    [true, 1],
    [false, 0],
  ])('resets the season through the action only once confirmed (%s)', async (confirmed, calls) => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => confirmed)
    );
    const user = userEvent.setup();
    renderHq(makeHubSnapshot());

    await user.click(await screen.findByRole('button', { name: 'Reset Season' }));

    expect(window.confirm).toHaveBeenCalledWith(RESET_CONFIRMATION);
    await waitFor(() => expect(resetSeason).toHaveBeenCalledTimes(calls));
  });

  it('shows none of them to a player who is not an admin', async () => {
    renderHq(makeHubSnapshot(), false);

    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(screen.queryByText('Development Tools')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change Team/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset Season' })).not.toBeInTheDocument();
  });

  it('shows no Start season to a player who is not an admin', async () => {
    renderHq(makeHubSnapshot({ season: null, weekCard: null }), false);

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start season' })).not.toBeInTheDocument();
  });

  it('shows none of them in production, Change Team included', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    renderHq(makeHubSnapshot({ season: null, weekCard: null }));

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change Team/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset Season' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start season' })).not.toBeInTheDocument();
    expect(screen.queryByText('Development Tools')).not.toBeInTheDocument();
  });
});
