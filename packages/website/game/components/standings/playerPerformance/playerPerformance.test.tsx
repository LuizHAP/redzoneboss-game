import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { PlayerPerformance } from './playerPerformance';

import { gamePaths } from '@game/navigation/gamePaths';
import type { StatLeadersRead } from '@game/server/data/stats/types';

/**
 * Characterization tests for the stat-category tabs in PlayerPerformance.
 *
 * Added alongside wrapping `onClick={() => setActiveCategoryString(...)}`. The nuqs
 * setter returns a promise, so passing its result into a void-typed onClick is what
 * no-misused-promises flagged. The click must still push the same query-state value,
 * so every assertion here holds identically before and after.
 */

vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: { id: 'team-1', primaryColor: '#000' } }),
}));

function leader(playerId: string, playerName: string, passingYards: number) {
  return {
    playerId,
    playerName,
    position: 'QB',
    teamId: 'team-1',
    teamName: 'Packers',
    teamCity: 'Green Bay',
    teamAbbreviation: 'GB',
    teamPrimaryColor: '#203731',
    teamSecondaryColor: '#FFB612',
    seasonId: 'season-1',
    gamesPlayed: 16,
    passingYards,
    passingTouchdowns: 30,
    interceptions: 5,
    completions: 380,
    attempts: 560,
    rushingYards: 100,
    rushingTouchdowns: 1,
    carries: 30,
    receivingYards: 0,
    receivingTouchdowns: 0,
    receptions: 0,
    targets: 0,
    tackles: 0,
    sacks: 0,
    forcedFumbles: 0,
    defensiveInterceptions: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    extraPointsMade: 0,
    extraPointsAttempted: 0,
    punts: 0,
    puntYards: 0,
  };
}

const onUrlUpdate = vi.fn();

const noLeaders: StatLeadersRead = {
  passingYards: [],
  passingTouchdowns: [],
  rushingYards: [],
  rushingTouchdowns: [],
  receivingYards: [],
  receivingTouchdowns: [],
  tackles: [],
  sacks: [],
  interceptions: [],
  fieldGoalsMade: [],
  extraPointsMade: [],
  puntYards: [],
};

const leaders: StatLeadersRead = {
  ...noLeaders,
  passingYards: [leader('p1', 'Aaron Rodgers', 4500)],
  passingTouchdowns: [leader('p2', 'Josh Allen', 4000)],
  extraPointsMade: [{ ...leader('p3', 'Justin Tucker', 0), position: 'K', extraPointsMade: 4 }],
  puntYards: [{ ...leader('p4', 'Michael Dickson', 0), position: 'P', punts: 6, puntYards: 241 }],
};

function renderPerformance(read: StatLeadersRead | null = leaders) {
  return render(
    <NuqsTestingAdapter onUrlUpdate={onUrlUpdate}>
      <PlayerPerformance leaders={read} />
    </NuqsTestingAdapter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('category tabs', () => {
  // Punters had no category and no stats, and kickers only their field goals
  it('shows the punting and extra point leaders', async () => {
    const user = userEvent.setup();
    renderPerformance();
    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Net Punting Yards/i }));
    await waitFor(() => {
      expect(screen.getByText('Michael Dickson')).toBeInTheDocument();
    });
    expect(screen.getByText('241')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Extra Points/i }));
    await waitFor(() => {
      expect(screen.getByText('Justin Tucker')).toBeInTheDocument();
    });
  });

  it('renders the leaders for the default passing-yards category', async () => {
    renderPerformance();

    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });
  });

  it('pushes the chosen category into query state on click', async () => {
    const user = userEvent.setup();
    renderPerformance();
    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Passing TDs/i }));

    await waitFor(() => {
      expect(onUrlUpdate).toHaveBeenCalled();
    });
    const search = onUrlUpdate.mock.calls.at(-1)?.[0]?.searchParams as URLSearchParams;
    expect(search.get('subTab')).toBe('passingTouchdowns');
  });

  it('swaps the displayed leaders after the category changes', async () => {
    const user = userEvent.setup();
    renderPerformance();
    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Passing TDs/i }));

    await waitFor(() => {
      expect(screen.getByText('Josh Allen')).toBeInTheDocument();
    });
  });

  it('does not throw when the click handler fires', async () => {
    const user = userEvent.setup();
    renderPerformance();
    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });

    await expect(
      user.click(screen.getByRole('button', { name: /Rushing Yards/i }))
    ).resolves.not.toThrow();
  });
});

describe('leader links', () => {
  const withOwnPlayer: StatLeadersRead = {
    ...leaders,
    rushingYards: [{ ...leader('p5', 'Saquon Barkley', 0), rushingYards: 1200 }],
    userTeamPlayer: {
      passingYards: { ...leader('p9', 'Jordan Love', 2100), rank: 14 },
      rushingYards: { ...leader('p8', 'Josh Jacobs', 0), rushingYards: 600, rank: 12 },
    },
  };

  it("links every leader and the coach's own player to the player's page", async () => {
    renderPerformance(withOwnPlayer);

    expect(await screen.findByRole('link', { name: /Aaron Rodgers/ })).toHaveAttribute(
      'href',
      gamePaths.playerFromLeaders('p1', 'passingYards')
    );
    expect(screen.getByRole('link', { name: /Jordan Love/ })).toHaveAttribute(
      'href',
      '/play/players/p9?from=standings&category=passingYards'
    );
  });

  it('carries the category on screen after the coach picks another', async () => {
    const user = userEvent.setup();
    renderPerformance(withOwnPlayer);
    await screen.findByText('Aaron Rodgers');

    await user.click(screen.getByRole('button', { name: /Rushing Yards/i }));

    expect(await screen.findByRole('link', { name: /Saquon Barkley/ })).toHaveAttribute(
      'href',
      '/play/players/p5?from=standings&category=rushingYards'
    );
    expect(screen.getByRole('link', { name: /Josh Jacobs/ })).toHaveAttribute(
      'href',
      '/play/players/p8?from=standings&category=rushingYards'
    );
  });
});

describe('empty state', () => {
  it('shows the empty message when the page read no leaders', () => {
    renderPerformance(null);

    expect(screen.getByText('No stat data available')).toBeInTheDocument();
  });
});

describe('defensive categories', () => {
  it.each([
    ['Tackles', 'tackles', { tackles: 12 }],
    ['Sacks', 'sacks', { sacks: 3 }],
    ['Interceptions', 'interceptions', { defensiveInterceptions: 2 }],
  ] as const)('lists the %s leaders', async (label, category, stat) => {
    const user = userEvent.setup();
    renderPerformance({
      ...noLeaders,
      passingYards: [leader('p1', 'Aaron Rodgers', 4500)],
      [category]: [{ ...leader('d1', 'Fred Warner', 0), position: 'MLB', ...stat }],
    });
    await waitFor(() => {
      expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: new RegExp(`^${label}`, 'i') }));

    await waitFor(() => {
      expect(screen.getByText('Fred Warner')).toBeInTheDocument();
    });
  });
});
