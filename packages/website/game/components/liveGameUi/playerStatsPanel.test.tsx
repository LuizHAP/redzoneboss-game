import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayerStatsPanel } from './playerStatsPanel';

import { buildInitialTeamStats } from '@game/lib/gamePlay/engineActions';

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
