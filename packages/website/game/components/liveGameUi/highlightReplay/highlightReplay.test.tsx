import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HighlightReplay } from './highlightReplay';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { HIGHLIGHT_REPLAY_MS, ROUTINE_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string, primaryColor: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor: '#000000',
});

const HOME = team('TB', '#d50a0a');
const AWAY = team('ATL', '#a71930');

const touchdown: FieldHighlight = {
  kind: 'touchdown',
  label: '45-YARD TOUCHDOWN',
  quarter: 1,
  offenseIsHome: false,
  teamIsHome: false,
  path: { segments: [{ kind: 'ground', from: 55, to: 100, team: 'offense' }] },
};
const twoPoint: FieldHighlight = {
  kind: 'two_point',
  label: '2-PT CONVERSION',
  quarter: 1,
  offenseIsHome: false,
  teamIsHome: false,
};

// The field holds the sequence and hands it to the replay
function Replay({ highlights }: { highlights: FieldHighlight[] }) {
  const sequence = useHighlightSequence(highlights);
  return <HighlightReplay sequence={sequence} homeTeam={HOME} awayTeam={AWAY} />;
}

/** The ball's spot in px; the field draws at 10 px a yard in tests, the left end line at 0 */
const ballAt = () => {
  const match = /translate\(([-\d.]+),([-\d.]+)\)/.exec(
    screen.getByTestId('highlight-ball').getAttribute('transform') ?? ''
  );
  return { x: Number(match?.[1]), y: Number(match?.[2]) };
};

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HighlightReplay', () => {
  it('replays each highlight of the play in turn', () => {
    render(<Replay highlights={[touchdown, twoPoint]} />);
    expect(screen.getByRole('status')).toHaveTextContent('ATL 45-YARD TOUCHDOWN');

    advance(HIGHLIGHT_REPLAY_MS);
    expect(screen.getByRole('status')).toHaveTextContent('ATL 2-PT CONVERSION');
  });

  // The field cleared itself after the last highlight, leaving nothing of the play until the next
  // snap, where the design keeps the path and the badge; the field's resting ball takes the ball's place.
  it('keeps the last highlight at rest until the next play: the trail at 60% and the badge', () => {
    const { rerender } = render(<Replay highlights={[touchdown]} />);

    advance(HIGHLIGHT_REPLAY_MS * 3);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '0.6');
    expect(screen.queryByTestId('highlight-ball')).not.toBeInTheDocument();
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('ATL 45-YARD TOUCHDOWN');

    rerender(<Replay highlights={[]} />);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });

  it('rests a routine replay after its own short time', () => {
    const run: FieldHighlight = {
      kind: 'routine',
      label: '',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
      path: { segments: [{ kind: 'ground', from: 30, to: 36, team: 'offense' }] },
      routine: { badge: [{ team: 'home' }, ' +6 YARDS'], team: 'home' },
    };
    render(<Replay highlights={[run]} />);

    advance(ROUTINE_REPLAY_MS - 1);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '1');
    advance(1);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '0.6');
  });

  it("writes a routine play's badge as the design does, the team's abbreviation where it goes", () => {
    const sack: FieldHighlight = {
      kind: 'routine',
      label: '',
      quarter: 1,
      offenseIsHome: false,
      teamIsHome: false,
      isSack: true,
      path: { segments: [{ kind: 'ground', from: 40, to: 33, team: 'offense' }] },
      routine: { badge: ['SACK · ', { team: 'away' }, ' −7'], team: 'home' },
    };
    render(<Replay highlights={[sack]} />);

    expect(screen.getByRole('status')).toHaveTextContent('SACK · ATL −7');
    advance(ROUTINE_REPLAY_MS);
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('SACK · ATL −7');
  });

  it('keeps a run stopped at the line on its line, with its badge and no trail', () => {
    const noGain: FieldHighlight = {
      kind: 'routine',
      label: '',
      quarter: 1,
      offenseIsHome: true,
      teamIsHome: true,
      snap: { lineOfScrimmage: 30, firstDownMarker: 40 },
      routine: { badge: [{ team: 'home' }, ' NO GAIN'], team: 'home' },
    };
    render(<Replay highlights={[noGain]} />);
    advance(ROUTINE_REPLAY_MS - 1);

    // The home team attacks right in the 1st quarter: its 30 is drawn at 400 px
    expect(ballAt().x).toBe(400);
    expect(screen.getByTestId('replay-badge')).toHaveTextContent('TB NO GAIN');
    expect(screen.queryByTestId('replay-segment')).not.toBeInTheDocument();
  });

  it("runs the ball from the snap to where the play ended, toward the offense's end zone", () => {
    render(<Replay highlights={[touchdown]} />);

    // The away team attacks to the left in the 1st quarter: its 55 is the home team's 45, drawn at
    // 550 px, and the touchdown ends on the left goal line, at 100 px
    expect(ballAt()).toEqual({ x: 550, y: 130 });
    advance(1500);
    expect(ballAt()).toEqual({ x: 100, y: 130 });
  });

  it('starts over when the next play brings a highlight like the last', () => {
    const { rerender } = render(<Replay highlights={[touchdown]} />);
    advance(HIGHLIGHT_REPLAY_MS);

    rerender(<Replay highlights={[{ ...touchdown }]} />);
    expect(ballAt().x).toBe(550);
    expect(screen.getByTestId('replay-trail')).toHaveAttribute('opacity', '1');
  });

  it("keeps the drive's last two plays on the field, fading, and starts a new drive clean", () => {
    const gain = (from: number, to: number, offenseIsHome = true): FieldHighlight => ({
      kind: 'routine',
      label: '',
      quarter: 1,
      offenseIsHome,
      teamIsHome: offenseIsHome,
      path: { segments: [{ kind: 'ground', from, to, team: 'offense' }] },
      routine: { badge: [{ team: 'home' }, ` +${to - from} YARDS`], team: 'home' },
    });
    const ghosts = () =>
      screen.queryAllByTestId('replay-ghost').map((ghost) => ghost.style.opacity);
    const { rerender } = render(<Replay highlights={[gain(30, 36)]} />);
    expect(ghosts()).toEqual([]);

    advance(ROUTINE_REPLAY_MS);
    rerender(<Replay highlights={[gain(36, 40)]} />);
    expect(ghosts()).toEqual(['0.35']);

    advance(ROUTINE_REPLAY_MS);
    rerender(<Replay highlights={[gain(40, 47)]} />);
    advance(ROUTINE_REPLAY_MS);
    rerender(<Replay highlights={[gain(47, 50)]} />);
    expect(ghosts()).toEqual(['0.35', '0.15']);

    rerender(<Replay highlights={[gain(50, 55, false)]} />);
    expect(ghosts()).toEqual([]);
  });

  it('draws nothing without a highlight', () => {
    render(<Replay highlights={[]} />);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });
});
