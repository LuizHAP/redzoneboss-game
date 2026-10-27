import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BroadcastFieldCard } from './broadcastFieldCard';
import type { BroadcastControlsProps, BroadcastFieldCardProps } from './types';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { useLatestCaption } from '@game/hooks/useLatestCaption/useLatestCaption';
import { NO_HIGHLIGHTS } from '@game/lib/gamePlay/noHighlights';
import { ROUTINE_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

// restoreAllMocks below drops the setup's matchMedia stub, which the coin toss reads.
vi.mock('@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion', () => ({
  usePrefersReducedMotion: () => false,
}));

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

const state = (overrides: Partial<SimulationGameState> = {}): SimulationGameState => ({
  gameId: 'g1',
  homeTeamId: 'CHI',
  awayTeamId: 'ATL',
  receivingTeamId: 'ATL',
  phase: 'normal_play',
  score: { home: 17, away: 14, homeByQuarter: [0, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
  possession: null,
  downAndDistance: null,
  clock: { quarter: 3, timeRemaining: 900, playClockRemaining: 40, isRunning: true },
  homeTimeouts: 3,
  awayTimeouts: 3,
  homeChallenges: 2,
  awayChallenges: 2,
  isKickoff: false,
  ...overrides,
});

const controls = (overrides: Partial<BroadcastControlsProps> = {}): BroadcastControlsProps => ({
  isPlaying: true,
  isPaused: false,
  isLoading: false,
  isGameOver: false,
  inCeremony: false,
  speed: 'fast',
  onStart: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
  onSpeedChange: vi.fn(),
  onSimulateInstantly: vi.fn(),
  ...overrides,
});

type CardProps = Omit<BroadcastFieldCardProps, 'sequence' | 'caption'> & {
  highlights?: FieldHighlight[];
};

// The page holds the replays' sequence and its caption and hands them to the card
function Card({ highlights = NO_HIGHLIGHTS, ...props }: CardProps) {
  const sequence = useHighlightSequence(highlights);
  const caption = useLatestCaption(sequence.highlight);
  return <BroadcastFieldCard {...props} sequence={sequence} caption={caption} />;
}

const card = (props: Partial<CardProps> = {}) =>
  render(
    <Card
      gameState={state()}
      homeTeam={CHI}
      awayTeam={ATL}
      ceremonyPhase="none"
      controls={controls()}
      {...props}
    />
  );

const run = (description: string, offense: 'home' | 'away'): FieldHighlight => ({
  kind: 'routine',
  label: '',
  quarter: 3,
  offenseIsHome: offense === 'home',
  teamIsHome: offense === 'home',
  path: { segments: [{ kind: 'ground', from: 30, to: 34, team: 'offense' }] },
  routine: { badge: [{ team: offense }, ' +4 YARDS'], team: offense },
  caption: { description, offense },
});
const quarterEnd: FieldHighlight = {
  kind: 'end_of_quarter',
  label: 'END OF Q3',
  quarter: 3,
  offenseIsHome: true,
  teamIsHome: true,
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('BroadcastFieldCard, the caption', () => {
  it('reads the play on the field, the offense in its chip, and keeps it through the quarter’s end', () => {
    const highlights = [
      run('Harlan pass to Reyes for 9', 'away'),
      run('Coleman for 4', 'home'),
      quarterEnd,
    ];
    card({ highlights });

    expect(screen.getByTestId('caption-chip')).toHaveTextContent('ATL');
    expect(screen.getByTestId('caption-text')).toHaveTextContent('Harlan pass to Reyes for 9');

    act(() => {
      vi.advanceTimersByTime(ROUTINE_REPLAY_MS);
    });
    expect(screen.getByTestId('caption-chip')).toHaveTextContent('CHI');
    expect(screen.getByTestId('caption-text')).toHaveTextContent('Coleman for 4');

    act(() => {
      vi.advanceTimersByTime(ROUTINE_REPLAY_MS);
    });
    expect(screen.getByTestId('caption-text')).toHaveTextContent('Coleman for 4');
  });

  it('shows no play before the first one, and the coin toss on the field', () => {
    card({ ceremonyPhase: 'coin_toss' });

    expect(screen.queryByTestId('caption-text')).not.toBeInTheDocument();
    expect(screen.getByTestId('coin-toss-scene')).toBeInTheDocument();
    expect(screen.getByText('The coin is in the air')).toBeInTheDocument();
  });
});

describe('BroadcastFieldCard, the controls', () => {
  it('starts the game, pauses it and resumes it from one button', () => {
    const start = controls({ isPlaying: false });
    const { rerender } = card({ controls: start });
    fireEvent.click(screen.getByRole('button', { name: 'PLAY' }));
    expect(start.onStart).toHaveBeenCalledOnce();

    const playing = controls();
    rerender(
      <Card
        gameState={state()}
        homeTeam={CHI}
        awayTeam={ATL}
        ceremonyPhase="none"
        controls={playing}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'PAUSE' }));
    expect(playing.onPause).toHaveBeenCalledOnce();

    const paused = controls({ isPaused: true });
    rerender(
      <Card
        gameState={state()}
        homeTeam={CHI}
        awayTeam={ATL}
        ceremonyPhase="none"
        controls={paused}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'PLAY' }));
    expect(paused.onResume).toHaveBeenCalledOnce();
  });

  it('has no button to step back or forth', () => {
    card();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'PAUSE',
      'FAST SIM',
      'FAST',
    ]);
  });

  it('offers no FAST SIM on a watched game, which only shows what was decided', () => {
    const { onSimulateInstantly: _fastSim, ...watched } = controls();
    card({ controls: watched });

    expect(screen.queryByRole('button', { name: 'FAST SIM' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PAUSE' })).toBeInTheDocument();
  });

  // The browser's own confirm box froze the whole page, and any tool driving it, until answered.
  it('asks in the page, with the game paused, before simulating the rest of it', () => {
    const playing = controls();
    card({ controls: playing });
    const confirm = vi.spyOn(window, 'confirm');

    fireEvent.click(screen.getByRole('button', { name: 'FAST SIM' }));
    const question = screen.getByRole('dialog', { name: 'Simulate the rest of this game?' });
    expect(playing.onPause).toHaveBeenCalledOnce();
    fireEvent.click(within(question).getByRole('button', { name: 'Keep playing' }));
    expect(playing.onResume).toHaveBeenCalledOnce();
    expect(playing.onSimulateInstantly).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'FAST SIM' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Simulate' }));
    expect(playing.onSimulateInstantly).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('leaves a paused game paused when the coach keeps playing', () => {
    const paused = controls({ isPaused: true });
    card({ controls: paused });

    fireEvent.click(screen.getByRole('button', { name: 'FAST SIM' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep playing' }));

    expect(paused.onPause).not.toHaveBeenCalled();
    expect(paused.onResume).not.toHaveBeenCalled();
  });

  it('offers no simulation before the game starts, during the ceremony or once it is over', () => {
    const { rerender } = card({ controls: controls({ isPlaying: false }) });
    expect(screen.queryByRole('button', { name: 'FAST SIM' })).not.toBeInTheDocument();

    rerender(
      <Card
        gameState={state()}
        homeTeam={CHI}
        awayTeam={ATL}
        ceremonyPhase="none"
        controls={controls({ isGameOver: true })}
      />
    );
    expect(screen.queryByRole('button', { name: 'FAST SIM' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PLAY' })).toBeDisabled();
  });

  it('switches between the game’s speeds and names the current one', () => {
    const fast = controls();
    const { rerender } = card({ controls: fast });
    fireEvent.click(screen.getByRole('button', { name: /Speed: fast/ }));
    expect(fast.onSpeedChange).toHaveBeenCalledWith('detailed');

    const detailed = controls({ speed: 'detailed' });
    rerender(
      <Card
        gameState={state()}
        homeTeam={CHI}
        awayTeam={ATL}
        ceremonyPhase="none"
        controls={detailed}
      />
    );
    expect(screen.getByRole('button', { name: /Speed: detailed/ })).toHaveTextContent('DETAILED');
    fireEvent.click(screen.getByRole('button', { name: /Speed: detailed/ }));
    expect(detailed.onSpeedChange).toHaveBeenCalledWith('fast');
  });
});

describe('BroadcastFieldCard, the progress', () => {
  it('fills with the share of the game played, full at the end', () => {
    const { rerender } = card();
    expect(screen.getByRole('progressbar', { name: 'Game played' })).toHaveAttribute(
      'aria-valuenow',
      '50'
    );

    rerender(
      <Card
        gameState={state({ phase: 'game_over' })}
        homeTeam={CHI}
        awayTeam={ATL}
        ceremonyPhase="none"
        controls={controls()}
      />
    );
    expect(screen.getByRole('progressbar', { name: 'Game played' })).toHaveAttribute(
      'aria-valuenow',
      '100'
    );
  });
});
