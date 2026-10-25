import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PlayerStatsPanel } from './playerStatsPanel';

import { buildInitialTeamStats } from '@game/lib/gamePlay/engineActions';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

describe('PlayerStatsPanel', () => {
  it('counts touchdowns scored on returns in the total', () => {
    render(
      <PlayerStatsPanel
        homeTeam={null}
        awayTeam={null}
        homeTeamStats={{
          ...buildInitialTeamStats('home', 'game-1'),
          passingTouchdowns: 1,
          rushingTouchdowns: 1,
          returnTouchdowns: 1,
        }}
        awayTeamStats={buildInitialTeamStats('away', 'game-1')}
        playerStats={[]}
      />
    );

    // Away value, label, home value.
    expect(screen.getByText('Total TDs').parentElement?.textContent).toBe('0Total TDs3');
  });
});

// The pause window's card follows the theme, white in the light theme, and the panel wrote its values
// and titles in fixed white, so the Statistics tab showed only its labels.
describe('the pause statistics in the light theme', () => {
  const panel = () =>
    render(
      <PlayerStatsPanel
        homeTeam={null}
        awayTeam={null}
        homeTeamStats={{ ...buildInitialTeamStats('home', 'game-1'), passingYards: 212 }}
        awayTeamStats={{ ...buildInitialTeamStats('away', 'game-1'), passingYards: 187 }}
        playerStats={[]}
      />
    );

  it("writes the Team rows' values in the theme's text color", () => {
    const { container } = panel();

    expect(container.querySelectorAll('.text-white')).toHaveLength(0);
    expect(screen.getByText('Total TDs').previousElementSibling).toHaveClass('text-foreground');
    expect(screen.getByText('Total TDs').nextElementSibling).toHaveClass('text-foreground');
  });

  it("counts a change of tab as the panel's tabs being used", async () => {
    panel();
    await userEvent.click(screen.getByRole('tab', { name: /passing/i }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'live.player_stats_tab' });
  });

  it("writes a category's title and values in the theme's text color", async () => {
    const { container } = panel();
    await userEvent.click(screen.getByRole('tab', { name: /passing/i }));

    expect(container.querySelectorAll('.text-white')).toHaveLength(0);
    expect(screen.getByRole('heading', { name: 'Passing Leaders' })).toHaveClass('text-foreground');
    expect(screen.getByText('212')).toHaveClass('text-foreground');
  });
});
