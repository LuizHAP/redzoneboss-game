import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { PlayerPerformance } from './playerPerformance';

import { gamePaths } from '@game/navigation/gamePaths';
import type { LeaderEntry, StatLeadersRead } from '@game/server/data/stats/types';

vi.mock('next-themes', () => ({ useTheme: () => ({ resolvedTheme: 'light' }) }));

const onUrlUpdate = vi.fn();

const team = {
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: null,
};

function entry(
  playerId: string,
  firstName: string,
  lastName: string,
  value: number,
  overrides: Partial<LeaderEntry> = {}
): LeaderEntry {
  return {
    playerId,
    firstName,
    lastName,
    position: 'QB',
    teamId: 'gb',
    photoUrl: null,
    gamesPlayed: 16,
    value,
    rank: 1,
    ...overrides,
  };
}

function read(
  category: StatLeadersRead['category'],
  rows: LeaderEntry[],
  ownPlayerId: string | null = null
): StatLeadersRead {
  return { category, rows, teams: { gb: team }, ownPlayerId };
}

const passing = read('passingYards', [
  entry('p1', 'Aaron', 'Rodgers', 4500),
  entry('p9', 'Jordan', 'Love', 2100, { rank: 2 }),
]);

function renderPerformance(
  leaders: StatLeadersRead | null = passing,
  searchParams?: Record<string, string>
) {
  return render(
    <NuqsTestingAdapter onUrlUpdate={onUrlUpdate} {...(searchParams ? { searchParams } : {})}>
      <PlayerPerformance leaders={leaders} />
    </NuqsTestingAdapter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('the list', () => {
  it('says it holds all the players, not the top ten', () => {
    renderPerformance();

    expect(screen.getByText('All players this season')).toBeInTheDocument();
    expect(screen.queryByText('Top 10 this season')).not.toBeInTheDocument();
    expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
  });

  it('shows the empty message and no bar for an empty list', () => {
    renderPerformance(read('sacks', []));

    expect(screen.getByText('No players found for this category')).toBeInTheDocument();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('shows the no data message when the page read nothing', () => {
    renderPerformance(null);

    expect(screen.getByText('No stat data available')).toBeInTheDocument();
  });

  it('highlights only the own player', () => {
    renderPerformance(read('passingYards', passing.rows, 'p9'));

    expect(screen.getAllByText('Your player')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Jordan Love/ })).toHaveTextContent('Your player');
    expect(screen.getByRole('link', { name: /Aaron Rodgers/ })).not.toHaveTextContent(
      'Your player'
    );
  });

  it("links each player to his page with the list's category", () => {
    renderPerformance();

    expect(screen.getByRole('link', { name: /Aaron Rodgers/ })).toHaveAttribute(
      'href',
      gamePaths.playerFromLeaders('p1', 'passingYards')
    );
  });
});

describe('category chips', () => {
  it('write the category to the address and read the page again', async () => {
    const user = userEvent.setup();
    renderPerformance();

    await user.click(screen.getByRole('button', { name: /Passing TDs/i }));

    await waitFor(() => {
      expect(onUrlUpdate).toHaveBeenCalled();
    });
    const update = onUrlUpdate.mock.calls.at(-1)?.[0];
    expect((update.searchParams as URLSearchParams).get('subTab')).toBe('passingTouchdowns');
    expect(update.options.shallow).toBe(false);
  });

  it('do not swap the rows on the client: the rows follow the leaders read', async () => {
    const user = userEvent.setup();
    const { rerender } = renderPerformance();

    await user.click(screen.getByRole('button', { name: /Passing TDs/i }));
    expect(screen.getByText('Aaron Rodgers')).toBeInTheDocument();
    expect(screen.queryByText('Josh Allen')).not.toBeInTheDocument();

    rerender(
      <NuqsTestingAdapter onUrlUpdate={onUrlUpdate}>
        <PlayerPerformance
          leaders={read('passingTouchdowns', [entry('p2', 'Josh', 'Allen', 40)])}
        />
      </NuqsTestingAdapter>
    );

    expect(await screen.findByText('Josh Allen')).toBeInTheDocument();
  });

  it('press the chip of the address, and the list is not busy at rest', () => {
    renderPerformance(read('sacks', [entry('d1', 'Fred', 'Warner', 12)]), { subTab: 'sacks' });

    expect(screen.getByRole('button', { name: /Sacks/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Passing Yards/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('region')).toHaveAttribute('aria-busy', 'false');
  });

  it.each([
    ['Tackles', 'tackles'],
    ['Interceptions', 'interceptions'],
    ['Net Punting Yards', 'puntYards'],
  ] as const)('label the %s list by its category', (label, category) => {
    renderPerformance(read(category, [entry('d1', 'Fred', 'Warner', 12)]), { subTab: category });

    expect(
      screen.getByRole('region', { name: `${label} leaders, all players` })
    ).toBeInTheDocument();
  });
});
