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

  it('shows the score by quarter when it adds up to the score', () => {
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

    expect(screen.getAllByText('Q2')).toHaveLength(2);
  });

  // A finished game reopened has its final score but no score by quarter, which read 0 0 0 0.
  it('leaves out a score by quarter that does not add up to the score', () => {
    render(
      <ScoreDisplay
        homeTeam={team('CLE')}
        awayTeam={team('GB')}
        score={{
          home: 17,
          away: 7,
          homeByQuarter: [0, 0, 0, 0, 0],
          awayByQuarter: [0, 0, 0, 0, 0],
        }}
        clock={{ quarter: 4, timeRemaining: 0, playClockRemaining: 0, isRunning: false }}
        homeTimeouts={0}
        awayTimeouts={0}
        isHomePossession
      />
    );

    expect(screen.queryByText('Q2')).not.toBeInTheDocument();
  });
});

// The home team's total in the line by quarter used a background token, near black (#262626) on
// the scoreboard's black panel in the dark theme; the visitor's red total read 3.7:1 there.
describe('the line by quarter in the dark theme', () => {
  it('writes both totals in white, like the quarter values', () => {
    render(
      <ScoreDisplay
        homeTeam={team('GB')}
        awayTeam={team('TEN')}
        score={{
          home: 10,
          away: 3,
          homeByQuarter: [7, 3, 0, 0, 0],
          awayByQuarter: [3, 0, 0, 0, 0],
        }}
        clock={{ quarter: 2, timeRemaining: 300, playClockRemaining: 40, isRunning: true }}
        homeTimeouts={3}
        awayTimeouts={3}
        isHomePossession
      />
    );

    const total = (abbreviation: string) =>
      screen
        .getAllByText(abbreviation)
        .map((label) => label.parentElement?.lastElementChild)
        .find((cell) => cell?.classList.contains('w-8') === true);

    expect(total('TEN')).toHaveTextContent('3');
    expect(total('TEN')).toHaveClass('text-white');
    expect(total('GB')).toHaveTextContent('10');
    expect(total('GB')).toHaveClass('text-white');
    expect(total('GB')).not.toHaveClass('text-accent');
  });
});
