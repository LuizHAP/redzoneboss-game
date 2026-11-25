import type { PlayerPage, PlayerStatLine } from '@endzone/shared/types/playerPage';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PlayerScreen } from './playerScreen';

import { hubTeams } from '@game/__tests__/mocks/hubSnapshot';
import { playerPageOriginOf } from '@game/lib/players/playerPageOrigin';
import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const fromNews = playerPageOriginOf({ from: 'news' });
const direct = playerPageOriginOf({});

const stats: PlayerStatLine = {
  gamesPlayed: 8,
  attempts: 0,
  completions: 0,
  passingYards: 0,
  passingTouchdowns: 0,
  interceptions: 0,
  carries: 177,
  rushingYards: 898,
  rushingTouchdowns: 8,
  targets: 71,
  receptions: 59,
  receivingYards: 515,
  receivingTouchdowns: 2,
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

function gibbs(overrides: Partial<PlayerPage> = {}): PlayerPage {
  return {
    player: {
      id: '00-0039139',
      firstName: 'Jahmyr',
      lastName: 'Gibbs',
      number: 0,
      position: 'RB',
      age: 24,
      experience: 2,
      college: 'Alabama',
      photoUrl: null,
    },
    team: hubTeams.GB!,
    seasonYear: 2026,
    stats,
    ranks: [
      {
        category: 'rushingYards',
        value: 898,
        rank: 9,
        ranked: 64,
        leader: { id: 'cmc', name: 'Christian McCaffrey', value: 1078 },
      },
    ],
    news: [
      {
        id: 'n8',
        week: 8,
        type: 'performance',
        importance: 2,
        title: 'Jahmyr Gibbs rushes for 182 yards',
        body: 'Detroit Lions beat Cincinnati Bengals 41-35.',
        teams: [hubTeams.GB!],
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the player page', () => {
  it('says who he is and how his season goes', () => {
    render(<PlayerScreen page={gibbs()} origin={fromNews} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Jahmyr Gibbs' })).toBeInTheDocument();
    expect(screen.getByText('#0 · Running back')).toBeInTheDocument();
    expect(screen.getByText('Age 24 · 3rd season · Alabama')).toBeInTheDocument();
    expect(screen.getByText('Scrimmage yds').nextElementSibling).toHaveTextContent('1,413');
  });

  it('places him among the leaders, with the leader and his total', () => {
    render(<PlayerScreen page={gibbs()} origin={fromNews} />);

    const card = screen.getByTestId('leader-rank');
    expect(within(card).getByText('898')).toBeInTheDocument();
    expect(within(card).getByText('9th')).toBeInTheDocument();
    expect(
      within(card).getByText('9th of 64 players · Leader: Christian McCaffrey, 1,078')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All league leaders →' })).toHaveAttribute(
      'href',
      gamePaths.standingsLeaders
    );
  });

  it('shows the blocks of his position and his news', () => {
    render(<PlayerScreen page={gibbs()} origin={fromNews} />);

    expect(screen.getByRole('heading', { name: 'Rushing' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Receiving' })).toBeInTheDocument();
    const news = screen.getByRole('region', { name: 'In the news' });
    expect(within(news).getByText('Jahmyr Gibbs rushes for 182 yards')).toBeInTheDocument();
  });

  it('says he has no stats yet, with no ranks or blocks', () => {
    render(<PlayerScreen page={gibbs({ stats: null, ranks: [], news: [] })} origin={direct} />);

    expect(screen.getByText('No stats this season yet.')).toBeInTheDocument();
    expect(screen.queryByTestId('leader-rank')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Rushing' })).toBeNull();
  });

  it('counts the visit once, with where it came from and his position', () => {
    const { rerender } = render(<PlayerScreen page={gibbs()} origin={fromNews} />);
    rerender(<PlayerScreen page={gibbs()} origin={fromNews} />);

    expect(trackEvent.mock.calls).toEqual([
      ['player_page_viewed', { source: 'news', position: 'RB' }],
      ['feature_used', { feature: 'player.page' }],
    ]);
  });

  it('goes back to the news from a news story', () => {
    render(<PlayerScreen page={gibbs()} origin={fromNews} />);

    expect(screen.getByRole('link', { name: '← League news' })).toHaveAttribute(
      'href',
      gamePaths.news
    );
  });

  it('goes back to the leaders of the category he was picked from, and counts it', () => {
    render(
      <PlayerScreen
        page={gibbs()}
        origin={playerPageOriginOf({ from: 'standings', category: 'rushingYards' })}
      />
    );

    expect(screen.getByRole('link', { name: '← League leaders' })).toHaveAttribute(
      'href',
      '/play/standings?tab=players&subTab=rushingYards'
    );
    expect(screen.queryByRole('link', { name: '← League news' })).toBeNull();
    expect(trackEvent).toHaveBeenCalledWith('player_page_viewed', {
      source: 'standings',
      position: 'RB',
    });
  });
});
