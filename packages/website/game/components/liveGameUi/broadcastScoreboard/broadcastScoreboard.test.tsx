import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BroadcastScoreboard } from './broadcastScoreboard';
import type { BroadcastScoreboardProps } from './types';

import type { TeamInfo } from '@game/lib/gamePlay/types';
import { contrastRatio } from '@game/lib/teamColor/readableTeamColor';

const team = (
  abbreviation: string,
  name: string,
  primaryColor: string,
  secondaryColor: string
): TeamInfo => ({
  id: abbreviation,
  name,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor,
});
const CHI = team('CHI', 'Bears', '#0B162A', '#C83803');
const ATL = team('ATL', 'Falcons', '#A71930', '#000000');

const board = (props: Partial<BroadcastScoreboardProps> = {}) =>
  render(
    <BroadcastScoreboard
      homeTeam={CHI}
      awayTeam={ATL}
      homeScore={17}
      awayScore={14}
      homeTimeouts={2}
      awayTimeouts={3}
      quarter={4}
      secondsLeft={155}
      possession="away"
      down={{ down: 1, distance: 10, firstDownMarker: 37 }}
      isFinal={false}
      {...props}
    />
  );
const left = () => within(screen.getByTestId('scoreboard-left'));
const right = () => within(screen.getByTestId('scoreboard-right'));

// The old scoreboard had no down and distance, and its teams sat in no broadcast order
describe('BroadcastScoreboard', () => {
  it("shows each team's logo in place of its box when it has one", () => {
    board({ awayTeam: { ...ATL, logoUrl: '/teamLogos/atl.png' } });

    expect(left().getByRole('img', { name: 'ATL Falcons' })).toHaveAttribute(
      'src',
      '/teamLogos/atl.png'
    );
    expect(right().getByTestId('team-box')).toHaveTextContent('CHI');
  });

  it('puts the away team on the left and the home team on the right, each with its box, name and score', () => {
    board();

    expect(left().getByTestId('team-box')).toHaveTextContent('ATL');
    expect(left().getByText('FALCONS')).toBeInTheDocument();
    expect(left().getByTestId('team-score')).toHaveTextContent('14');
    expect(right().getByTestId('team-box')).toHaveTextContent('CHI');
    expect(right().getByText('BEARS')).toBeInTheDocument();
    expect(right().getByTestId('team-score')).toHaveTextContent('17');
  });

  it('shows the quarter, the clock and the down and distance in the middle', () => {
    board();
    const clock = within(screen.getByTestId('scoreboard-clock'));

    expect(clock.getByText('Q4')).toBeInTheDocument();
    expect(clock.getByText('2:35')).toBeInTheDocument();
    expect(clock.getByTestId('down-chip')).toHaveTextContent('1ST & 10');
  });

  it('marks the timeouts each team has left', () => {
    board();
    const used = (side: typeof left) =>
      side()
        .getAllByTestId('timeout-mark')
        .map((mark) => mark.getAttribute('data-used'));

    expect(used(left)).toEqual(['false', 'false', 'false']);
    expect(used(right)).toEqual(['false', 'false', 'true']);
  });

  it('sets the ball beside the team that has it', () => {
    const { rerender } = board();
    expect(left().getByTestId('possession-ball')).toBeInTheDocument();
    expect(right().queryByTestId('possession-ball')).not.toBeInTheDocument();

    rerender(
      <BroadcastScoreboard
        homeTeam={CHI}
        awayTeam={ATL}
        homeScore={17}
        awayScore={14}
        homeTimeouts={2}
        awayTimeouts={3}
        quarter={4}
        secondsLeft={150}
        possession="home"
        down={null}
        isFinal={false}
      />
    );
    expect(right().getByTestId('possession-ball')).toBeInTheDocument();
    expect(left().queryByTestId('possession-ball')).not.toBeInTheDocument();
  });

  it('reads OT in overtime, GOAL inside the 10, and FINAL at the end', () => {
    const { unmount } = board({ quarter: 5, down: { down: 3, distance: 4, firstDownMarker: 100 } });
    expect(screen.getByText('OT')).toBeInTheDocument();
    expect(screen.getByTestId('down-chip')).toHaveTextContent('3RD & GOAL');
    unmount();

    board({ isFinal: true, possession: null, secondsLeft: 0 });
    expect(screen.getAllByText('FINAL')).toHaveLength(2);
    expect(screen.queryByTestId('possession-ball')).not.toBeInTheDocument();
  });

  it("writes each team's abbreviation readable on its box", () => {
    board();

    for (const box of screen.getAllByTestId('team-box')) {
      const { backgroundColor, color } = box.style;
      const hex = (rgb: string) =>
        `#${(rgb.match(/\d+/g) ?? []).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
      expect(contrastRatio(hex(color), hex(backgroundColor))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
