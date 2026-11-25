import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FieldVisualization } from './fieldVisualization';
import type { FieldVisualizationProps } from './types';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { fieldPercent } from '@game/lib/gamePlay/fieldScale';
import { NO_HIGHLIGHTS, NO_SEQUENCE } from '@game/lib/gamePlay/noHighlights';
import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';
import { readableTeamColor } from '@game/lib/teamColor/readableTeamColor';

const team = (abbreviation: string, primaryColor: string, secondaryColor: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor,
});

const HOME = team('ATL', '#a71930', '#000000');
const AWAY = team('NYJ', '#125740', '#ffffff');

const field = (props: { isHomePossession: boolean; lineOfScrimmage: number; quarter?: number }) =>
  render(
    <FieldVisualization
      lineOfScrimmage={props.lineOfScrimmage}
      firstDownMarker={props.lineOfScrimmage + 10}
      homeTeam={HOME}
      awayTeam={AWAY}
      isHomePossession={props.isHomePossession}
      quarter={props.quarter ?? 1}
      sequence={NO_SEQUENCE}
    />
  );

// The page holds the replays' sequence and hands it to the field
function Replaying({
  highlights,
  ...props
}: Omit<FieldVisualizationProps, 'sequence'> & { highlights: FieldHighlight[] }) {
  return <FieldVisualization {...props} sequence={useHighlightSequence(highlights)} />;
}

const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

// The line of scrimmage is the offense's own, but the away team's spot was read as the home
// team's: away at its own 25 showed "Opp 25", and the first-down marker vanished whenever the
// offense attacked to the left.
describe('FieldVisualization', () => {
  it('shows the first-down marker whichever way the offense attacks', () => {
    field({ isHomePossession: false, lineOfScrimmage: 25, quarter: 1 });
    expect(screen.getByTestId('first-down-line').style.left).toBe(fieldPercent(65));
  });
});

// The field was drawn with end zones a tenth wide each, a green gradient and the down and distance
// laid over the bottom of the turf, where the replay runs.
describe('FieldVisualization, the design', () => {
  it('gives each end zone a twelfth of the field, in its team color', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });
    const left = screen.getByTestId('end-zone-left');
    const right = screen.getByTestId('end-zone-right');

    expect(left.style.width).toBe(fieldPercent(0));
    expect(right.style.width).toBe(fieldPercent(0));
    expect(left.style.backgroundColor).toBe(rgb(HOME.primaryColor));
    expect(right.style.backgroundColor).toBe(rgb(AWAY.primaryColor));
  });

  it("writes each end zone's team in its second color, readable on the first", () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });
    const name = within(screen.getByTestId('end-zone-left')).getByText('ATL');

    expect(name.style.color).toBe(rgb(readableTeamColor(HOME.secondaryColor, HOME.primaryColor)));
  });

  it('swaps the end zones when the teams change ends', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25, quarter: 2 });

    expect(within(screen.getByTestId('end-zone-left')).getByText('NYJ')).toBeInTheDocument();
    expect(within(screen.getByTestId('end-zone-right')).getByText('ATL')).toBeInTheDocument();
  });

  it('lays the grass in 5-yard stripes of two greens, goal line to goal line', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });
    const stripes = screen.getAllByTestId('turf-stripe');

    expect(screen.getByTestId('field-turf').style.backgroundColor).toBe(rgb('#2b6631'));
    expect(stripes).toHaveLength(20);
    expect(stripes[0]!.style.left).toBe(fieldPercent(0));
    expect(stripes[0]!.style.backgroundColor).toBe(rgb('#2a6330'));
    expect(stripes[1]!.style.backgroundColor).toBe(rgb('#2f6e35'));
  });

  it('stands an amber goalpost on each end line', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });

    for (const side of ['left', 'right']) {
      const post = within(screen.getByTestId(`end-zone-${side}`)).getByTestId('goalpost');
      expect(post.style.backgroundColor).toBe(rgb('#fbbf24'));
    }
  });

  it('draws the line of scrimmage in blue and the first down in yellow, 3 px wide', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });
    const scrimmage = screen.getByTestId('line-of-scrimmage');
    const firstDown = screen.getByTestId('first-down-line');

    expect(scrimmage.style.backgroundColor).toBe(rgb('#2f7bff'));
    expect(scrimmage.style.left).toBe(fieldPercent(25));
    expect(firstDown.style.backgroundColor).toBe(rgb('#ffd60a'));
    expect(firstDown.style.left).toBe(fieldPercent(35));
    expect(scrimmage.className).toContain('w-[3px]');
  });

  it('stops the lines and the ball sliding to the next snap when the system asks for less motion', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });

    for (const id of ['line-of-scrimmage', 'first-down-line', 'resting-ball']) {
      expect(screen.getByTestId(id).getAttribute('class')).toContain(
        'motion-reduce:transition-none'
      );
    }
  });

  it('is 190 px tall on phones, 230 on tablets and 260 on wide screens', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25 });

    expect(screen.getByTestId('field').className.split(' ')).toEqual(
      expect.arrayContaining(['h-[190px]', 'sm:h-[230px]', 'lg:h-[260px]'])
    );
  });
});

// The resting ball was the same brown ball for both teams: only the banner under the field said
// whose ball it was.
describe('FieldVisualization, who has the ball', () => {
  const ARROW_RIGHT = '18,-5 26,0 18,5';
  const ARROW_LEFT = '-18,-5 -26,0 -18,5';
  const ring = () => screen.getByTestId('possession-ring');
  const arrow = () => screen.getByTestId('possession-arrow');

  it('rings the ball in the color of the team with it and points at the end zone it attacks', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25, quarter: 1 });

    expect(ring()).toHaveAttribute('stroke', '#a71930');
    expect(arrow()).toHaveAttribute('fill', '#a71930');
    expect(arrow()).toHaveAttribute('points', ARROW_RIGHT);
  });

  it('turns the arrow when the teams change ends, and when the ball changes hands', () => {
    field({ isHomePossession: true, lineOfScrimmage: 25, quarter: 2 });
    expect(arrow()).toHaveAttribute('points', ARROW_LEFT);
  });

  it('rings a team whose color blends into the grass in its second color', () => {
    field({ isHomePossession: false, lineOfScrimmage: 25, quarter: 1 });

    expect(ring()).toHaveAttribute('stroke', '#ffffff');
    expect(arrow()).toHaveAttribute('points', ARROW_LEFT);
  });
});

// The field showed the next play's line of scrimmage and first down, and its side of the field,
// while the last play replayed.
describe('FieldVisualization, during a replay', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // NYJ kicked from the ATL 30 at the end of the second quarter; ATL has the ball at its 25 next, in
  // the third, attacking right
  const fieldGoal: FieldHighlight = {
    kind: 'field_goal',
    label: '47-YARD FIELD GOAL',
    quarter: 2,
    offenseIsHome: false,
    teamIsHome: false,
    path: { segments: [{ kind: 'kick', from: 63, to: 110, team: 'offense' }] },
    snap: { lineOfScrimmage: 70, firstDownMarker: null },
  };
  const replaying = (highlights: FieldHighlight[], quarter = 3) => {
    vi.useFakeTimers();
    render(
      <Replaying
        lineOfScrimmage={25}
        firstDownMarker={35}
        homeTeam={HOME}
        awayTeam={AWAY}
        isHomePossession
        quarter={quarter}
        highlights={highlights}
      />
    );
  };
  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  it("draws the kick's line of scrimmage and side, with no first down, then the next play's", () => {
    replaying([fieldGoal]);

    // In the second quarter NYJ defends the left end zone and attacks right: its 70 is drawn at 70
    expect(within(screen.getByTestId('end-zone-left')).getByText('NYJ')).toBeInTheDocument();
    expect(screen.getByTestId('line-of-scrimmage').style.left).toBe(fieldPercent(70));
    expect(screen.queryByTestId('first-down-line')).not.toBeInTheDocument();

    advance(HIGHLIGHT_REPLAY_MS);
    expect(within(screen.getByTestId('end-zone-left')).getByText('ATL')).toBeInTheDocument();
    expect(screen.getByTestId('line-of-scrimmage').style.left).toBe(fieldPercent(25));
    expect(screen.getByTestId('first-down-line').style.left).toBe(fieldPercent(35));
  });

  it('keeps a trail at rest while the field keeps its side', () => {
    replaying([{ ...fieldGoal, quarter: 3 }]);
    advance(HIGHLIGHT_REPLAY_MS);
    expect(screen.getByTestId('highlight-replay')).toBeInTheDocument();
  });

  // At rest the replay's ball stayed where the kick came down, in the end zone, while the next
  // snap was at the 25, and it said nothing about whose ball it was
  it("hands the rest to the ball at the next snap's line, in the next offense's colors", () => {
    const touchback: FieldHighlight = {
      kind: 'routine',
      label: '',
      quarter: 3,
      offenseIsHome: false,
      teamIsHome: false,
      path: { segments: [{ kind: 'kick', from: 35, to: 106, team: 'offense' }] },
      snap: { lineOfScrimmage: 35, firstDownMarker: null },
      routine: { badge: ['TOUCHBACK'], team: null },
    };
    replaying([touchback]);

    expect(screen.getByTestId('highlight-ball')).toBeInTheDocument();
    expect(screen.queryByTestId('resting-ball')).not.toBeInTheDocument();

    advance(ROUTINE_REPLAY_MS);
    expect(screen.queryByTestId('highlight-ball')).not.toBeInTheDocument();
    expect(screen.getByTestId('resting-ball').style.left).toBe(fieldPercent(25));
    expect(screen.getByTestId('possession-ring')).toHaveAttribute('stroke', '#a71930');
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('TOUCHBACK');
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '0.6');
  });

  it('drops a trail at rest drawn on the other side', () => {
    replaying([fieldGoal]);
    advance(HIGHLIGHT_REPLAY_MS);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
    expect(screen.getByTestId('resting-ball')).toBeInTheDocument();
  });

  it('moves to the next snap with no highlights, without starting a sequence over and over', () => {
    const props = {
      firstDownMarker: 35,
      homeTeam: HOME,
      awayTeam: AWAY,
      isHomePossession: true,
      quarter: 1,
      highlights: NO_HIGHLIGHTS,
    };
    const { rerender } = render(<Replaying lineOfScrimmage={25} {...props} />);
    rerender(<Replaying lineOfScrimmage={30} {...props} />);

    expect(screen.getByTestId('line-of-scrimmage').style.left).toBe(fieldPercent(30));
  });
});

// The field kept the last snap's lines and ball under the game's end
describe('FieldVisualization, at the end of the game', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('draws FINAL on a field with no lines and no ball, and keeps it there', () => {
    vi.useFakeTimers();
    render(
      <Replaying
        lineOfScrimmage={25}
        firstDownMarker={35}
        homeTeam={HOME}
        awayTeam={AWAY}
        isHomePossession
        quarter={4}
        highlights={[
          {
            kind: 'final',
            label: 'FINAL',
            quarter: 4,
            offenseIsHome: true,
            teamIsHome: true,
            score: { home: 24, away: 21 },
          },
        ]}
      />
    );
    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_REPLAY_MS + 1000);
    });

    expect(screen.getByTestId('big-word')).toHaveTextContent('FINAL');
    expect(screen.queryByTestId('line-of-scrimmage')).not.toBeInTheDocument();
    expect(screen.queryByTestId('first-down-line')).not.toBeInTheDocument();
    expect(screen.queryByTestId('resting-ball')).not.toBeInTheDocument();
  });
});

describe('FieldVisualization, a play with its players', () => {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  const sketch = {
    formation: 'shotgun' as const,
    alignment: 'nickel' as const,
    players: [],
    ball: [[0, 40, 26.65] as [number, number, number]],
    air: null,
    hotId: null,
    named: [],
    endT: 0.95,
  };
  const play = (withSketch: boolean): FieldHighlight => ({
    kind: 'routine',
    label: '',
    quarter: 1,
    offenseIsHome: true,
    teamIsHome: true,
    path: { segments: [{ kind: 'ground', from: 40, to: 46, team: 'offense' }] },
    snap: { lineOfScrimmage: 40, firstDownMarker: 50 },
    routine: { badge: [], team: null },
    ...(withSketch ? { sketch } : {}),
  });
  const shown = (highlight: FieldHighlight) =>
    render(
      <FieldVisualization
        lineOfScrimmage={46}
        firstDownMarker={50}
        homeTeam={HOME}
        awayTeam={AWAY}
        isHomePossession
        quarter={1}
        sequence={{ highlight, replayKey: 'snap-1', resting: false }}
      />
    );

  it('draws the players instead of the ball-only replay', () => {
    shown(play(true));
    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });

  it('keeps the ball-only replay for a play the server did not lay out', () => {
    shown(play(false));
    expect(screen.queryByTestId('field-players')).not.toBeInTheDocument();
  });

  // A touchdown pass drawn with its players lost the TOUCHDOWN across the field, which only the
  // ball-only replay wrote
  it('writes TOUCHDOWN across the field over a touchdown drawn with its players', () => {
    vi.useFakeTimers();
    const { routine: _routine, ...pass } = play(true);
    shown({
      ...pass,
      kind: 'touchdown',
      label: '5-YARD TOUCHDOWN',
      path: { segments: [{ kind: 'air', from: 95, to: 100, team: 'offense' }] },
      snap: { lineOfScrimmage: 95, firstDownMarker: null },
    });
    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_REPLAY_MS - 300);
    });

    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.getByTestId('big-word')).toHaveTextContent('TOUCHDOWN');
    vi.useRealTimers();
  });

  // A 4th down stopped at the goal line looked like a touchdown: the players reached the end zone
  // and nothing on the field said otherwise
  it('writes TURNOVER ON DOWNS over a 4th down stopped short, drawn with its players', () => {
    vi.useFakeTimers();
    const { routine: _routine, ...run } = play(true);
    shown({
      ...run,
      kind: 'turnover_on_downs',
      label: 'TURNOVER ON DOWNS',
      path: { segments: [{ kind: 'ground', from: 97, to: 98, team: 'offense' }] },
      snap: { lineOfScrimmage: 97, firstDownMarker: 100 },
    });
    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_REPLAY_MS - 300);
    });

    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.getByTestId('big-word')).toHaveTextContent('TURNOVER ON DOWNS');
    vi.useRealTimers();
  });
});
