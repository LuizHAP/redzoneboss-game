import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ScoreDisplay } from './scoreDisplay';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#123456',
  secondaryColor: '#654321',
});

// The scoreboard showed "PLAY CLOCK 40" the whole game: the live game goes from snap to snap
// and keeps no play clock, so the browser wrote a constant there.
describe('ScoreDisplay', () => {
  it('shows the game clock and no play clock the game does not keep', () => {
    render(
      <ScoreDisplay
        homeTeam={team('GB')}
        awayTeam={team('TEN')}
        score={{ home: 7, away: 0, homeByQuarter: [7, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] }}
        clock={{ quarter: 1, timeRemaining: 101, playClockRemaining: 40, isRunning: true }}
        homeTimeouts={3}
        awayTimeouts={3}
        isHomePossession
      />
    );

    expect(screen.getByText('1:41')).toBeInTheDocument();
    expect(screen.queryByText(/play clock/i)).not.toBeInTheDocument();
  });
});
