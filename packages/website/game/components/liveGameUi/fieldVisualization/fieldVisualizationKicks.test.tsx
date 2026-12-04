import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FieldVisualization } from './fieldVisualization';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { attacksRight } from '@game/lib/gamePlay/fieldOrientation';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

vi.mock('../fieldPlayers/fieldPlayers', () => ({
  FieldPlayers: ({
    attacksRight: right,
    playKey,
    resting,
  }: {
    attacksRight: boolean;
    playKey: string;
    resting: boolean;
  }) => (
    <div
      data-testid="field-players"
      data-attacks-right={String(right)}
      data-play-key={playKey}
      data-resting={String(resting)}
    />
  ),
}));

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#a71930',
  secondaryColor: '#000000',
});
const HOME = team('ATL');
const AWAY = team('NYJ');

const sketch = (formation: 'punt' | 'field_goal' | 'kickoff') => ({
  formation,
  alignment:
    formation === 'punt'
      ? ('punt_return' as const)
      : formation === 'kickoff'
        ? ('kickoff_return' as const)
        : ('field_goal_block' as const),
  players: [],
  ball: [[0, 40, 26.65] as [number, number, number]],
  air: [0.3, 0.8] as [number, number],
  hotId: null,
  named: [],
  endT: 0.9,
});

const routine = { badge: [], team: null };
const kick = (over: Partial<FieldHighlight>): FieldHighlight => ({
  kind: 'routine',
  label: '',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  snap: { lineOfScrimmage: 60, firstDownMarker: null },
  ...(over.kind === undefined ? { routine } : {}),
  ...over,
});

function shown(highlight: FieldHighlight, speed: 'fast' | 'detailed' = 'fast') {
  return render(
    <FieldVisualization
      lineOfScrimmage={60}
      firstDownMarker={70}
      homeTeam={HOME}
      awayTeam={AWAY}
      isHomePossession
      quarter={1}
      speed={speed}
      sequence={{ highlight, replayKey: 'snap-1', resting: false }}
    />
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('FieldVisualization, a kick with its players', () => {
  it('draws a punt with its players instead of the ball-only replay and resting ball', () => {
    shown(
      kick({
        sketch: sketch('punt'),
        playType: 'punt',
        path: { segments: [{ kind: 'kick', from: 47, to: 92, team: 'offense' }] },
      })
    );
    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
    expect(screen.queryByTestId('resting-ball')).not.toBeInTheDocument();
  });

  it.each([
    ['the owner field goal from the 2', 91, 'FG GOOD · 19 YDS'],
    ['a field goal from the 30', 63, 'FG GOOD · 47 YDS'],
  ])('shows the badge of %s over its players', (_name, from, text) => {
    shown(
      kick({
        kind: 'field_goal',
        label: '19-YARD FIELD GOAL',
        sketch: sketch('field_goal'),
        playType: 'field_goal',
        path: { segments: [{ kind: 'kick', from, to: 110, team: 'offense' }] },
      })
    );
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.getByTestId('replay-badge')).toHaveTextContent(text);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });

  it('shows the badge of a punt over its players', () => {
    shown(
      kick({
        sketch: sketch('punt'),
        playType: 'punt',
        path: { segments: [{ kind: 'kick', from: 47, to: 92, team: 'offense' }] },
      })
    );
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByTestId('replay-badge')).toBeInTheDocument();
  });

  it('shows no badge over a run drawn with its players', () => {
    shown(
      kick({
        kind: 'big_play',
        label: '25-YARD RUN',
        playType: 'run',
        sketch: { ...sketch('punt'), formation: 'shotgun', alignment: 'nickel' },
        path: { segments: [{ kind: 'ground', from: 60, to: 85, team: 'offense' }] },
      })
    );
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByTestId('replay-badge')).not.toBeInTheDocument();
  });

  it.each([
    ['NO GOOD', undefined],
    ['BLOCKED', true],
  ])('puts the word %s over a field goal drawn with its players', (word, blocked) => {
    shown(
      kick({
        kind: 'missed_field_goal',
        label: 'MISSED FIELD GOAL',
        decisive: {},
        sketch: sketch('field_goal'),
        playType: 'field_goal',
        path: {
          segments: [
            {
              kind: 'kick',
              from: 73,
              to: blocked === true ? 80 : 110,
              team: 'offense',
              ...(blocked === true ? { blocked } : {}),
            },
          ],
        },
      })
    );
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.getByTestId('big-word')).toHaveTextContent(word);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });
});

describe('FieldVisualization, the follow-up kicks with their players', () => {
  it.each([
    ['an extra point', 'field_goal', 'extra_point'],
    ['a kickoff', 'kickoff', 'kickoff'],
  ] as const)('draws %s with its players', (_name, formation, playType) => {
    shown(kick({ sketch: sketch(formation), playType, followUp: true }));
    expect(screen.getByTestId('field-players')).toBeInTheDocument();
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });

  it.each([2, 3])('draws a kickoff on the side quarter %i uses', (quarter) => {
    shown(kick({ quarter, sketch: sketch('kickoff'), playType: 'kickoff', followUp: true }));
    expect(screen.getByTestId('field-players')).toHaveAttribute(
      'data-attacks-right',
      String(attacksRight(true, quarter))
    );
  });

  it('gives the try and the kickoff each the 4.2 s line-up in turn at detailed', () => {
    const aTry = kick({ sketch: sketch('field_goal'), playType: 'extra_point', followUp: true });
    const kickoff = kick({ sketch: sketch('kickoff'), playType: 'kickoff', followUp: true });
    const list = [aTry, kickoff];
    function Sequenced() {
      return (
        <FieldVisualization
          lineOfScrimmage={60}
          firstDownMarker={70}
          homeTeam={HOME}
          awayTeam={AWAY}
          isHomePossession
          quarter={1}
          speed="detailed"
          sequence={useHighlightSequence(list, 'detailed')}
        />
      );
    }
    render(<Sequenced />);
    const players = () => screen.getByTestId('field-players');
    const at = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });

    at(4199);
    expect(players().dataset.playKey).toMatch(/-0$/);
    at(1);
    expect(players().dataset.playKey).toMatch(/-1$/);
    expect(players().dataset.resting).toBe('false');
    at(4199);
    expect(players().dataset.resting).toBe('false');
    at(1);
    expect(players().dataset.resting).toBe('true');
  });
});
