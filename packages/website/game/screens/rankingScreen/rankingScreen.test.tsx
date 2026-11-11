import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RankingScreen } from './rankingScreen';

import {
  makeRankingBoard,
  makeRankingPage,
  makeRankingRow,
  makeRankingRows,
} from '@game/__tests__/mocks/rankingPage';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const NOW = '2026-11-13T10:00:00.000Z';

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the public coach ranking', () => {
  it('shows the title, the intro and the three board tabs as links', () => {
    render(<RankingScreen page={makeRankingPage()} board="week" now={NOW} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Coach ranking' })).toBeInTheDocument();
    expect(screen.getByText(/Playoff games count double/)).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Ranking boards' }));
    expect(tabs.getByRole('link', { name: 'This week' })).toHaveAttribute('href', '/ranking');
    expect(tabs.getByRole('link', { name: 'Best season' })).toHaveAttribute(
      'href',
      '/ranking?board=season'
    );
    expect(tabs.getByRole('link', { name: 'Career' })).toHaveAttribute(
      'href',
      '/ranking?board=career'
    );
    expect(tabs.getByRole('link', { name: 'This week' })).toHaveAttribute('aria-current', 'page');
  });

  it('puts the top three on the podium and the rest in the table', () => {
    render(<RankingScreen page={makeRankingPage()} board="week" now={NOW} />);

    const podium = within(screen.getByRole('list', { name: 'Podium' }));
    expect(podium.getAllByTestId('podium-card')).toHaveLength(3);
    expect(podium.getByText('coach_1')).toBeInTheDocument();
    expect(podium.queryByText('coach_4')).not.toBeInTheDocument();
    const rows = screen.getAllByTestId('ranking-row');
    expect(rows).toHaveLength(4);
    expect(within(rows[0]!).getByText('4')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('coach_4')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('170')).toBeInTheDocument();
  });

  it('sets coach names and team names in the body font', () => {
    render(<RankingScreen page={makeRankingPage()} board="week" now={NOW} />);

    expect(screen.getByText('coach_1').className).not.toContain('font-display');
    expect(screen.getByText('coach_5').className).not.toContain('font-display');
  });

  it('paints each podium card with its medal colour', () => {
    render(<RankingScreen page={makeRankingPage()} board="week" now={NOW} />);

    const cards = screen.getAllByTestId('podium-card');
    expect(cards[0]).toHaveStyle({ borderTopColor: '#d4af37' });
    expect(cards[1]).toHaveStyle({ borderTopColor: '#a3a3a3' });
    expect(cards[2]).toHaveStyle({ borderTopColor: '#b0703c' });
  });

  it('shows the change of each row: places gained, lost, none and new', () => {
    const rows = [
      ...makeRankingRows(3),
      makeRankingRow({ position: 4, userId: 'u4', username: 'up', change: 2 }),
      makeRankingRow({ position: 5, userId: 'u5', username: 'down', change: -1 }),
      makeRankingRow({ position: 6, userId: 'u6', username: 'same', change: 0 }),
      makeRankingRow({ position: 7, userId: 'u7', username: 'fresh', change: 'new' }),
    ];
    render(<RankingScreen page={makeRankingPage(rows)} board="week" now={NOW} />);

    const [up, down, same, fresh] = screen.getAllByTestId('ranking-row');
    expect(within(up!).getByText('▲ 2')).toBeInTheDocument();
    expect(within(up!).getByText('Up 2 places')).toBeInTheDocument();
    expect(within(down!).getByText('▼ 1')).toBeInTheDocument();
    expect(within(same!).getByText('–')).toBeInTheDocument();
    expect(within(fresh!).getByText('New')).toBeInTheDocument();
  });

  it('draws a row without a team and leaves its logo out', () => {
    const rows = [...makeRankingRows(3), makeRankingRow({ position: 4, userId: 'u4', team: null })];
    render(<RankingScreen page={makeRankingPage(rows)} board="week" now={NOW} />);

    const [row] = screen.getAllByTestId('ranking-row');
    expect(within(row!).getByText('coachlu')).toBeInTheDocument();
    expect(within(row!).queryByRole('img')).not.toBeInTheDocument();
  });

  it('explains each board under the tabs', () => {
    const page = makeRankingPage();
    const { rerender } = render(<RankingScreen page={page} board="week" now={NOW} />);
    expect(
      screen.getByText('This week, from Monday 00:00 UTC. It starts again in 3 days.')
    ).toBeInTheDocument();

    rerender(<RankingScreen page={page} board="season" now={NOW} />);
    expect(screen.getByText("Each coach's best single season.")).toBeInTheDocument();

    rerender(<RankingScreen page={page} board="career" now={NOW} />);
    expect(screen.getByText('All games a coach has played, in every season.')).toBeInTheDocument();
  });

  it('shows the empty state, with no podium nor table, before any game was played', () => {
    render(<RankingScreen page={makeRankingPage([])} board="week" now={NOW} />);

    expect(
      screen.getByText('No coach has earned points yet. The ranking starts with the first game.')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('podium-card')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('draws only a podium when there are no more than three coaches', () => {
    render(<RankingScreen page={makeRankingPage(makeRankingRows(2))} board="week" now={NOW} />);

    expect(screen.getAllByTestId('podium-card')).toHaveLength(2);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('the ranking for a signed-in coach', () => {
  const mine = makeRankingRow({
    position: 7,
    userId: 'user-7',
    username: 'coach_7',
    change: 2,
    points: 184,
  });
  const me = { week: mine, season: null, career: null };

  it('shows a signed-out visitor no banner and no highlighted row', () => {
    render(<RankingScreen page={makeRankingPage()} board="week" now={NOW} />);

    expect(screen.queryByTestId('ranking-me')).not.toBeInTheDocument();
    expect(document.querySelector('[aria-current="true"]')).toBeNull();
  });

  it('shows the own position, points and change above the table, and highlights the own row', () => {
    render(<RankingScreen page={makeRankingPage(makeRankingRows(7), me)} board="week" now={NOW} />);

    const banner = screen.getByTestId('ranking-me');
    expect(banner).toHaveTextContent('You');
    expect(banner).toHaveTextContent('7th · 184 pts');
    expect(banner).toHaveTextContent('Up 2 places since last week.');
    const own = screen
      .getAllByTestId('ranking-row')
      .filter((row) => row.getAttribute('aria-current') === 'true');
    expect(own).toHaveLength(1);
    expect(own[0]).toHaveTextContent('coach_7');
    expect(own[0]!.className).toContain('bg-primary/10');
  });

  it('highlights the podium card of a coach on the podium', () => {
    const first = { ...me, week: makeRankingRow({ position: 1, userId: 'user-1', points: 200 }) };
    render(
      <RankingScreen page={makeRankingPage(makeRankingRows(7), first)} board="week" now={NOW} />
    );

    const [card] = screen.getAllByTestId('podium-card');
    expect(card).toHaveAttribute('aria-current', 'true');
  });

  it('shows the banner for a coach outside the first 100 and highlights nothing in the table', () => {
    const outside = {
      ...me,
      week: makeRankingRow({ position: 140, userId: 'far', points: 12, change: 'new' }),
    };
    render(
      <RankingScreen page={makeRankingPage(makeRankingRows(7), outside)} board="week" now={NOW} />
    );

    expect(screen.getByTestId('ranking-me')).toHaveTextContent('140th · 12 pts');
    expect(screen.getByTestId('ranking-me')).toHaveTextContent('New on this board.');
    expect(
      screen.getAllByTestId('ranking-row').every((row) => row.getAttribute('aria-current') === null)
    ).toBe(true);
  });

  it('shows no banner on a board the coach is not on', () => {
    render(
      <RankingScreen page={makeRankingPage(makeRankingRows(7), me)} board="season" now={NOW} />
    );

    expect(screen.queryByTestId('ranking-me')).not.toBeInTheDocument();
  });

  it('says down and no change in the banner', () => {
    const down = { ...me, week: { ...mine, change: -3 } };
    const { rerender } = render(
      <RankingScreen page={makeRankingPage(makeRankingRows(7), down)} board="week" now={NOW} />
    );
    expect(screen.getByTestId('ranking-me')).toHaveTextContent('Down 3 places since last week.');

    rerender(
      <RankingScreen
        page={makeRankingPage(makeRankingRows(7), { ...me, week: { ...mine, change: 0 } })}
        board="week"
        now={NOW}
      />
    );
    expect(screen.getByTestId('ranking-me')).toHaveTextContent('No change since last week.');
  });
});

describe('the ranking views', () => {
  it('counts one view of the board, with whether the visitor is signed in', () => {
    render(<RankingScreen page={makeRankingPage()} board="season" now={NOW} />);

    expect(trackEvent).toHaveBeenCalledWith('ranking_viewed', {
      board: 'season',
      signed_in: false,
    });
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'ranking' });
    expect(trackEvent.mock.calls.filter(([name]) => name === 'ranking_viewed')).toHaveLength(1);
  });

  it('counts a signed-in view as signed in', () => {
    const me = { week: null, season: null, career: null };
    render(<RankingScreen page={makeRankingPage(makeRankingRows(7), me)} board="week" now={NOW} />);

    expect(trackEvent).toHaveBeenCalledWith('ranking_viewed', { board: 'week', signed_in: true });
  });

  it('counts the next board once, not again on a rerender of the same board', () => {
    const page = makeRankingPage();
    const { rerender } = render(<RankingScreen page={page} board="week" now={NOW} />);
    rerender(<RankingScreen page={page} board="week" now={NOW} />);
    rerender(<RankingScreen page={page} board="career" now={NOW} />);

    expect(trackEvent.mock.calls.filter(([name]) => name === 'ranking_viewed')).toEqual([
      ['ranking_viewed', { board: 'week', signed_in: false }],
      ['ranking_viewed', { board: 'career', signed_in: false }],
    ]);
  });
});

it('keeps a board with its own rows apart from the others', () => {
  const page = makeRankingPage();
  page.boards.career = makeRankingBoard('career', [
    makeRankingRow({ username: 'career_king', points: 900 }),
  ]);

  render(<RankingScreen page={page} board="career" now={NOW} />);

  expect(screen.getByText('career_king')).toBeInTheDocument();
  expect(screen.queryByText('coach_1')).not.toBeInTheDocument();
});
