import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BroadcastFieldCard } from './broadcastFieldCard';
import type { BroadcastControlsProps } from './types';

import { replayRunOf } from '@game/lib/gamePlay/playSketch/sketchTiming';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

vi.mock('../fieldPlayers/fieldPlayers', () => ({
  FieldPlayers: ({ sketch }: { sketch: { formation: string } }) => (
    <div data-testid="field-players" data-formation={sketch.formation} />
  ),
}));

HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#d50a0a',
  secondaryColor: '#ff7900',
});

const sketch = {
  formation: 'shotgun' as const,
  alignment: 'nickel' as const,
  players: [],
  ball: [[0, 40, 26.65] as [number, number, number]],
  air: [0.4, 0.6] as [number, number],
  hotId: null,
  named: [],
  endT: 0.95,
};

const highlight = (withSketch: boolean, playType = 'pass'): FieldHighlight => ({
  kind: 'routine',
  label: '',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  routine: { badge: [], team: null },
  playType,
  ...(withSketch ? { sketch } : {}),
});

const controls = (onHoldForReplay = vi.fn()): BroadcastControlsProps => ({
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
  onHoldForReplay,
});

function card(withSketch: boolean, onHold = vi.fn()) {
  render(
    <BroadcastFieldCard
      gameState={null}
      homeTeam={team('TB')}
      awayTeam={team('ATL')}
      sequence={{ highlight: highlight(withSketch), replayKey: 'snap-1', resting: true }}
      caption={null}
      ceremonyPhase="none"
      controls={controls(onHold)}
    />
  );
  return onHold;
}

describe('the replay of the last play', () => {
  it('replays it in slow motion, holding the next snap for as long and counting it', () => {
    const onHold = card(true);

    fireEvent.click(screen.getByRole('button', { name: 'Slow motion' }));
    fireEvent.click(screen.getByRole('button', { name: '↺ Replay' }));

    expect(onHold).toHaveBeenCalledWith(replayRunOf(true).duration);
    expect(trackEvent).toHaveBeenCalledWith('live_play_replayed', {
      speed: 'slow',
      play_type: 'pass',
    });
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'live.replay' });
    expect(screen.getByRole('button', { name: '↺ Replay' })).toBeDisabled();
  });

  it('offers no replay for a play drawn without players', () => {
    card(false);
    expect(screen.queryByRole('button', { name: '↺ Replay' })).toBeNull();
  });
});

describe('the replay after a touchdown', () => {
  it('replays the touchdown with its players while the extra point is on the field', () => {
    const props = {
      gameState: null,
      homeTeam: team('TB'),
      awayTeam: team('ATL'),
      caption: null,
      ceremonyPhase: 'none' as const,
      controls: controls(),
    };
    const { rerender } = render(
      <BroadcastFieldCard
        {...props}
        sequence={{ highlight: highlight(true), replayKey: 'td', resting: true }}
      />
    );
    rerender(
      <BroadcastFieldCard
        {...props}
        sequence={{ highlight: highlight(false), replayKey: 'extra-point', resting: false }}
      />
    );
    expect(screen.queryByTestId('field-players')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '↺ Replay' }));

    expect(screen.getByTestId('field-players')).toBeInTheDocument();
  });
});

describe('the replay reports the real play type', () => {
  const props = {
    gameState: null,
    homeTeam: team('TB'),
    awayTeam: team('ATL'),
    caption: null,
    ceremonyPhase: 'none' as const,
    controls: controls(),
  };
  const shown = (h: FieldHighlight, key: string) => (
    <BroadcastFieldCard {...props} sequence={{ highlight: h, replayKey: key, resting: true }} />
  );
  const lastReplayed = () =>
    trackEvent.mock.calls.filter(([name]) => name === 'live_play_replayed').at(-1)![1];

  it.each(['punt', 'field_goal', 'run', 'pass'])('a %s', (playType) => {
    trackEvent.mockClear();
    render(shown(highlight(true, playType), playType));
    fireEvent.click(screen.getByRole('button', { name: '↺ Replay' }));
    expect(lastReplayed()).toEqual({ speed: 'normal', play_type: playType });
  });

  it('stays on the touchdown snap while its try and its kickoff are on the field', () => {
    trackEvent.mockClear();
    const drawn = (formation: 'shotgun' | 'field_goal' | 'kickoff', playType: string) => ({
      ...highlight(true, playType),
      sketch: { ...sketch, formation },
    });
    const { rerender } = render(shown(drawn('shotgun', 'pass'), 'td'));
    rerender(shown({ ...drawn('field_goal', 'extra_point'), followUp: true }, 'try'));
    rerender(shown({ ...drawn('kickoff', 'kickoff'), followUp: true }, 'kickoff'));
    expect(screen.getByTestId('field-players').dataset.formation).toBe('kickoff');

    fireEvent.click(screen.getByRole('button', { name: '↺ Replay' }));

    expect(lastReplayed()).toEqual({ speed: 'normal', play_type: 'pass' });
    expect(screen.getByTestId('field-players').dataset.formation).toBe('shotgun');
  });

  it('is unavailable while only the opening kickoff has been shown', () => {
    render(shown({ ...highlight(true, 'kickoff'), followUp: true }, 'opening'));
    expect(screen.queryByRole('button', { name: '↺ Replay' })).toBeNull();
  });
});
