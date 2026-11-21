import type { PlaySketch } from '@endzone/shared/types/playSketch';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FieldPlayers } from './fieldPlayers';

import { sketchFrame } from '@game/lib/gamePlay/playSketch/sketchFrame';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const sketch: PlaySketch = {
  formation: 'shotgun',
  alignment: 'nickel',
  players: [
    {
      id: 'egbuka',
      number: 2,
      name: 'Emeka Egbuka',
      position: 'WR',
      overall: 93,
      side: 'offense',
      keys: [
        [0, 40, 10],
        [0.12, 40, 10],
        [1, 56, 16],
      ],
      route: true,
    },
    {
      id: 'hughes',
      number: 21,
      name: 'Mike Hughes',
      position: 'CB',
      overall: 79,
      side: 'defense',
      keys: [
        [0, 47, 30],
        [0.12, 47, 30],
        [1, 57, 30],
      ],
      route: false,
    },
  ],
  ball: [
    [0, 40, 26.65],
    [1, 56, 16],
  ],
  air: null,
  hotId: 'egbuka',
  named: [],
  endT: 0.95,
};

const props = {
  sketch,
  attacksRight: true,
  run: null,
  playKey: 'k1',
  resting: true,
  colors: { offense: '#d50a0a', defense: '#a71930' },
  offenseTeamName: 'Tampa Bay Buccaneers',
  defenseTeamName: 'Atlanta Falcons',
};

// The fallback size the field uses before it has a layout, as in tests
const WIDTH = 1200;
const HEIGHT = 260;

// jsdom has no 2D context; the drawing is covered by the frame's own tests
HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
// nor pointer events: a tap carries its coordinates as a mouse event does
window.PointerEvent ??= MouseEvent as unknown as typeof PointerEvent;

describe('FieldPlayers', () => {
  it('draws the play on a canvas over the field', () => {
    render(<FieldPlayers {...props} />);
    expect(
      screen.getByRole('img', { name: "The play's players on the field" })
    ).toBeInTheDocument();
  });

  it('tells who a player is on hover and closes when the pointer leaves', () => {
    render(<FieldPlayers {...props} />);
    const end = sketchFrame(sketch, 1, true).players[0]!;
    const layer = screen.getByTestId('field-players');

    fireEvent.mouseMove(layer, { clientX: end.x * WIDTH, clientY: end.y * HEIGHT });

    const tip = screen.getByRole('tooltip');
    expect(tip).toHaveTextContent('#2 Emeka Egbuka');
    expect(tip).toHaveTextContent('WR · OVR 93 · Tampa Bay Buccaneers');
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'live.player_hover' });

    fireEvent.mouseLeave(layer);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('names a defender with his own team and shows nothing away from the players', () => {
    render(<FieldPlayers {...props} />);
    const layer = screen.getByTestId('field-players');
    const corner = sketchFrame(sketch, 1, true).players[1]!;

    fireEvent.pointerDown(layer, { clientX: corner.x * WIDTH, clientY: corner.y * HEIGHT });
    expect(screen.getByRole('tooltip')).toHaveTextContent('CB · OVR 79 · Atlanta Falcons');

    fireEvent.pointerDown(layer, { clientX: 5, clientY: 5 });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
