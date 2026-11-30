import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayByPlayList } from './playByPlayList';

import type { PlayCaption, TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string, primaryColor: string, secondaryColor: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor,
});
const CHI = team('CHI', '#0B162A', '#C83803');
const ATL = team('ATL', '#A71930', '#000000');

const KICKOFF: SimulationEvent = {
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 2:41',
  eventType: 'play',
  description: 'CHI kicks off, ATL returns it 30 yards.',
  details: { playType: 'kickoff', result: 'return', points: 0, returnYards: 30 },
};
const snap = (
  description: string,
  details: Record<string, unknown> = {},
  time = 'Q4 2:35 ATL'
): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time,
  eventType: 'play',
  description,
  details: {
    playType: 'pass',
    result: 'complete',
    yardsGained: 9,
    down: 1,
    distance: 10,
    yardLine: 27,
    offenseTeamId: 'ATL',
    highlight: null,
    ...details,
  },
});
const PASS = snap('Harlan pass to Reyes for 9 yards.');

const list = (plays: SimulationEvent[], caption: PlayCaption | null = null, quarter = 4) =>
  render(
    <PlayByPlayList
      plays={plays}
      homeTeam={CHI}
      awayTeam={ATL}
      quarter={quarter}
      caption={caption}
    />
  );
const rows = () => screen.getAllByTestId('play-row');
const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

// The play-by-play lived only in the pause window, oldest first, and read "Q1 Q1 14:37 TB"
describe('PlayByPlayList', () => {
  it('lists the plays newest first: the clock, the down and distance at the spot, the tag, the play', () => {
    list([KICKOFF, PASS]);
    const [top, bottom] = rows().map((row) => within(row));

    expect(top!.getByText('2:35')).toBeInTheDocument();
    expect(top!.getByText('1ST & 10 · ATL 27')).toBeInTheDocument();
    expect(top!.getByTestId('play-row-tag')).toHaveTextContent('+9');
    expect(top!.getByText('Harlan pass to Reyes for 9 yards.')).toBeInTheDocument();
    expect(bottom!.getByText('KICKOFF')).toBeInTheDocument();
    expect(bottom!.getByTestId('play-row-tag')).toHaveTextContent('RET 30');
  });

  it('names the quarter in its header, OT after the fourth, and scrolls past 420 px', () => {
    const { unmount } = list([PASS]);
    expect(screen.getByRole('heading', { name: 'PLAY-BY-PLAY' })).toBeInTheDocument();
    expect(screen.getByText('Q4')).toBeInTheDocument();
    expect(screen.getByRole('list').className).toContain('max-h-[420px]');
    expect(screen.getByRole('list').className).toContain('overflow-y-auto');
    unmount();

    list([PASS], null, 5);
    expect(screen.getByText('OT')).toBeInTheDocument();
  });

  it("draws each row's bar in the offense's color, amber on a highlight", () => {
    list([
      PASS,
      snap('Coleman for 4 yards.', { offenseTeamId: 'CHI', yardsGained: 4 }),
      snap('Harlan to Reyes, TOUCHDOWN', { highlight: { kind: 'touchdown' } }),
    ]);
    const bars = screen.getAllByTestId('play-row-bar').map((bar) => bar.style.backgroundColor);

    expect(bars[0]).toBe('var(--bc-amber)');
    // CHI's navy fades into the dark panel: its bar is the navy lightened, never its orange
    expect(bars[1]).toBe(rgb('#2F5EB3'));
    expect(bars[2]).toBe(rgb('#B91C35'));
  });

  it('writes a loss in red and a highlight in amber', () => {
    list([
      snap('Harlan sacked for -7.', { yardsGained: -7, isSack: true }),
      snap('Harlan to Reyes, TOUCHDOWN', {
        highlight: { kind: 'touchdown' },
        isScoring: true,
        result: 'touchdown',
      }),
    ]);
    const [touchdown, sack] = screen.getAllByTestId('play-row-tag');

    expect(touchdown).toHaveTextContent('TD');
    expect(touchdown!.className).toContain('text-broadcast-amber');
    expect(sack).toHaveTextContent('−7');
    expect(sack!.className).toContain('text-broadcast-loss');
  });

  it('lights the play on the field, and no other', () => {
    list([KICKOFF, PASS], { description: 'Harlan pass to Reyes for 9 yards.', offense: 'away' });
    const [pass, kickoff] = rows();

    expect(pass).toHaveAttribute('aria-current', 'true');
    expect(kickoff).not.toHaveAttribute('aria-current');
  });

  it('only shows: no row is a button that replays it', () => {
    list([KICKOFF, PASS]);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says so before the first play', () => {
    list([]);
    expect(screen.getByText('No plays yet')).toBeInTheDocument();
  });
});

describe('an injury row', () => {
  const HURT: SimulationEvent = {
    timestamp: 0,
    gameId: 'g1',
    quarter: 4,
    time: 'Q4 2:30',
    eventType: 'injury',
    description: 'Chris Godwin Jr. is hurt (knee) and will not return.',
    details: { injury: true, side: 'away', position: 'WR', weeks: null, playerId: 'p1' },
  };

  it('shows the red dot and the Injury tag, with no yards, and is not counted as a play', () => {
    list([PASS, HURT]);

    const row = within(screen.getByTestId('injury-row'));
    expect(
      row.getByText('Chris Godwin Jr. is hurt (knee) and will not return.')
    ).toBeInTheDocument();
    expect(row.getByTestId('play-row-tag')).toHaveTextContent('INJURY');
    expect(screen.getAllByTestId('play-row')).toHaveLength(1);
  });
});
