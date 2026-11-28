import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { markShown } from '@game/hooks/useFreshCentral/shownReads';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';
import { DevelopmentToolsProvider } from '@game/lib/developmentToolsProvider';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const franchise = {
  selectedFranchise: { id: 'team-gb' },
  isLoading: false,
};
vi.mock('@game/lib/franchise', () => ({ useFranchise: () => franchise }));

const createSeason = vi.fn();
vi.mock('@game/server/actions/season/createSeason', () => ({ createSeason: () => createSeason() }));
vi.mock('@game/server/actions/season/resetSeason', () => ({ resetSeason: vi.fn() }));
vi.mock('@game/server/actions/me/restartCareer', () => ({ restartCareer: vi.fn() }));
vi.mock('@game/server/actions/me/leaveTeam', () => ({ leaveTeam: vi.fn() }));

function renderHq(
  snapshot: HubSnapshot | null | undefined,
  isAdmin = true,
  readId: string = crypto.randomUUID()
) {
  return render(
    <DevelopmentToolsProvider isAdmin={isAdmin} username="coach">
      <CareerProvider>
        {snapshot !== undefined && <CareerHub snapshot={snapshot} />}
        <DashboardScreen agenda={null} readId={readId} />
      </CareerProvider>
    </DevelopmentToolsProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  setPathname('/play/dashboard');
  createSeason.mockResolvedValue({ ok: true, data: { seasonId: 'season-new' } });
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

describe('the Central brought back from history', () => {
  it('shows the placeholder and reads the page again for a read already shown', async () => {
    const readId = crypto.randomUUID();
    markShown(readId);
    await new Promise((resolve) => setTimeout(resolve, 0));

    renderHq(makeHubSnapshot(), true, readId);

    await waitFor(() => expect(router.refresh).toHaveBeenCalledOnce());
    expect(screen.getByTestId('hq-skeleton')).toBeInTheDocument();
    expect(screen.queryByTestId('week-game-card')).not.toBeInTheDocument();
  });

  it('shows the Central for a fresh read', async () => {
    renderHq(makeHubSnapshot());

    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe('admin and development tools', () => {
  it('shows an admin the Restart from zero button, in production too', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    renderHq(makeHubSnapshot());

    expect(await screen.findByRole('button', { name: 'Restart from zero' })).toBeInTheDocument();
  });

  it('shows no admin tools to a player who is not an admin', async () => {
    renderHq(makeHubSnapshot(), false);

    expect(await screen.findByTestId('week-game-card')).toBeInTheDocument();
    expect(screen.queryByText('Admin tools')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change Team/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset Season' })).not.toBeInTheDocument();
  });

  it('shows no Start season to a player who is not an admin', async () => {
    renderHq(makeHubSnapshot({ season: null, weekCard: null }), false);

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start season' })).not.toBeInTheDocument();
  });

  it('shows no Start season in production, even to an admin', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    renderHq(makeHubSnapshot({ season: null, weekCard: null }));

    expect(await screen.findByText('No active season')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start season' })).not.toBeInTheDocument();
  });
});
