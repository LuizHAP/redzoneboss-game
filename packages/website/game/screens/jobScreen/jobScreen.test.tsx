import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JobScreen } from './jobScreen';

import { makeJobHistoryRow, makeJobPage, makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';
import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the job page', () => {
  it('shows the status, the job score and its weights', () => {
    render(
      <JobScreen press={null} page={makeJobPage({ standing: makeJobStanding({ score: 72 }) })} />
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Job security' })).toBeInTheDocument();
    expect(screen.getByText('Secure')).toBeInTheDocument();
    expect(
      screen.getByText(/Job score 72 · owner 50%, fans 25%, locker room 25%/)
    ).toBeInTheDocument();
  });

  it('shows the three meters with the change of the last game and why each moves', () => {
    render(<JobScreen press={null} page={makeJobPage()} />);

    expect(screen.getByRole('meter', { name: 'Owner' })).toHaveAttribute('aria-valuenow', '73');
    expect(screen.getByRole('meter', { name: 'Fans' })).toHaveAttribute('aria-valuenow', '77');
    expect(screen.getByRole('meter', { name: 'Locker room' })).toHaveAttribute(
      'aria-valuenow',
      '65'
    );
    expect(screen.getByText('+3 last game')).toBeInTheDocument();
    expect(screen.getByText('+4 last game')).toBeInTheDocument();
    expect(screen.getByText('0 last game')).toBeInTheDocument();
    expect(
      screen.getByText('Close wins cost a little: the room wants margin.')
    ).toBeInTheDocument();
  });

  it('shows the goal, its position, the lineup rank and both dismissal lines', () => {
    render(<JobScreen press={null} page={makeJobPage({ strengthRank: 11 })} />);

    const goal = within(screen.getByRole('region', { name: 'Season goal' }));
    expect(goal.getByText('Make the playoffs')).toBeInTheDocument();
    expect(goal.getByText('Ahead')).toBeInTheDocument();
    expect(goal.getByText(/11th of 32/)).toBeInTheDocument();
    expect(goal.getByText(/6 wins/)).toHaveTextContent('expected to have 4.3 by now');
    expect(goal.getByText(/Dismissal line:/).parentElement).toHaveTextContent(
      'job score under 20 for three games in a row, after Week 6.'
    );
    expect(goal.getByText(/Black Monday:/).parentElement).toHaveTextContent(
      'job score under 30, or owner under 20 when the goal was the playoffs or better.'
    );
  });

  it('draws a line for each meter across the games played, labelled by week', () => {
    const { container } = render(<JobScreen press={null} page={makeJobPage()} />);

    const chart = within(screen.getByRole('region', { name: 'Trust by game' }));
    expect(chart.getByRole('img')).toHaveAccessibleName(
      'Owner, fans and locker room trust in each of the last 2 games'
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(3);
    expect(chart.getByText('W1')).toBeInTheDocument();
    expect(chart.getByText('W2')).toBeInTheDocument();
  });

  it('says the chart and the table start after the first game', () => {
    render(<JobScreen press={null} page={makeJobPage({ history: [] })} />);

    expect(
      screen.getByText('The chart starts after the first game of your team.')
    ).toBeInTheDocument();
    expect(screen.getByText(/No games yet/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('lists what moved the numbers, the newest game first', () => {
    render(<JobScreen press={null} page={makeJobPage()} />);

    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('L 17-24 vs DET')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('-3')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Owner: lost at home to DET')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('W 27-20 at CHI')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Owner: won at CHI')).toBeInTheDocument();
  });

  it('joins the factors of a game in its why column', () => {
    render(
      <JobScreen
        press={null}
        page={makeJobPage({
          history: [
            makeJobHistoryRow({
              factors: [
                { week: 1, meter: 'owner', delta: 4, code: 'road_win', opponent: 'CHI' },
                { week: 1, meter: 'fans', delta: 3, code: 'upset_win', opponent: 'CHI' },
              ],
            }),
          ],
        })}
      />
    );

    expect(
      screen.getByText('Owner: won at CHI · Fans: upset win over CHI, a team ranked above yours')
    ).toBeInTheDocument();
  });

  it('links back to the HQ', () => {
    render(<JobScreen press={null} page={makeJobPage()} />);

    expect(screen.getByRole('link', { name: '← HQ' })).toHaveAttribute('href', gamePaths.dashboard);
  });

  it('counts the visit once, with the status', () => {
    const { rerender } = render(
      <JobScreen
        press={null}
        page={makeJobPage({ standing: makeJobStanding({ status: 'hot_seat' }) })}
      />
    );
    rerender(
      <JobScreen
        press={null}
        page={makeJobPage({ standing: makeJobStanding({ status: 'hot_seat' }) })}
      />
    );

    expect(trackEvent).toHaveBeenCalledWith('job_status_viewed', {
      source: 'job_page',
      status: 'hot_seat',
    });
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'job_security' });
    expect(trackEvent).toHaveBeenCalledTimes(2);
  });

  it('sets the history text in the body font', () => {
    render(<JobScreen press={null} page={makeJobPage()} />);

    expect(screen.getByText('Owner: won at CHI').className).not.toContain('font-display');
  });

  it('records the latest answered press conference between the goal and the history', () => {
    render(<JobScreen page={makeJobPage()} press={makeAnsweredPressView()} />);

    const press = screen.getByRole('heading', { name: 'Press conference' });
    const goal = screen.getByRole('region', { name: 'Season goal' });
    const table = screen.getByRole('table');
    expect(goal.compareDocumentPosition(press) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(press.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no press block while the latest question is pending or there is none', () => {
    const { rerender } = render(<JobScreen page={makeJobPage()} press={makePressView()} />);
    expect(screen.queryByRole('heading', { name: 'Press conference' })).not.toBeInTheDocument();

    rerender(<JobScreen page={makeJobPage()} press={null} />);
    expect(screen.queryByRole('heading', { name: 'Press conference' })).not.toBeInTheDocument();
  });
});
