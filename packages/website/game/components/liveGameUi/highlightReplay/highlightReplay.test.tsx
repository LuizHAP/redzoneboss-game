import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HighlightReplay } from './highlightReplay';

import { HIGHLIGHT_REPLAY_MS } from '@game/lib/gamePlay/fieldHighlights';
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
  path: { startYardLine: 55, yardsGained: 45 },
};
const twoPoint: FieldHighlight = {
  kind: 'two_point',
  label: '2-PT CONVERSION',
  quarter: 1,
  offenseIsHome: false,
  teamIsHome: false,
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HighlightReplay', () => {
  it('replays each highlight of the play in turn, then clears the field', () => {
    render(<HighlightReplay highlights={[touchdown, twoPoint]} homeTeam={HOME} awayTeam={AWAY} />);
    expect(screen.getByRole('status')).toHaveTextContent('ATL45-YARD TOUCHDOWN');

    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_REPLAY_MS);
    });
    expect(screen.getByRole('status')).toHaveTextContent('ATL2-PT CONVERSION');

    act(() => {
      vi.advanceTimersByTime(HIGHLIGHT_REPLAY_MS);
    });
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });

  it("runs the ball from the snap to where the play ended, toward the offense's end zone", () => {
    render(<HighlightReplay highlights={[touchdown]} homeTeam={HOME} awayTeam={AWAY} />);
    const ball = screen.getByTestId('highlight-ball');

    // The away team attacks to the left in the 1st quarter: its 45 is drawn at 45% from the
    // right, and the touchdown ends past the left goal line.
    expect(ball.style.left).toBe('45%');
    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(ball.style.left).toBe('0%');
  });

  it('draws nothing without a highlight', () => {
    render(<HighlightReplay highlights={[]} homeTeam={HOME} awayTeam={AWAY} />);
    expect(screen.queryByTestId('highlight-replay')).not.toBeInTheDocument();
  });
});
