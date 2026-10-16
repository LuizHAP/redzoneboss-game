import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EndZoneLights } from './endZoneLights';

import type { ReplayScene } from '@game/lib/gamePlay/replayTypes';

const scene = (attacksRight: boolean): ReplayScene => ({
  attacksRight,
  segments: [],
  marks: [],
  stop: 1250,
  badge: { label: '', team: null, withAbbreviation: false },
  dimBall: false,
  lights: [
    { endZone: 'attacked', color: '#fbbf24', start: 1250, opacity: 0.22, fade: 600, rest: 0.2 },
  ],
  word: null,
});

const lightsAt = (attacksRight: boolean, time: number) =>
  render(
    <svg>
      <EndZoneLights
        scene={scene(attacksRight)}
        time={time}
        size={{ width: 1200, height: 260 }}
        scale={1}
        colorOf={() => '#000000'}
        fieldColorOf={() => '#000000'}
      />
    </svg>
  );

describe('EndZoneLights', () => {
  it('lights nothing before the ball gets there', () => {
    lightsAt(true, 1249);
    expect(screen.queryByTestId('end-zone-light')).not.toBeInTheDocument();
  });

  it('lights the end zone the offense attacks, whichever way it goes', () => {
    lightsAt(true, 1250);
    expect(screen.getByTestId('end-zone-light')).toHaveAttribute('x', '1100');
    expect(screen.getByTestId('end-zone-light')).toHaveAttribute('width', '100');
    expect(screen.getByTestId('end-zone-light')).toHaveAttribute('fill', '#fbbf24');
  });

  it('lights the left end zone when the offense attacks left', () => {
    lightsAt(false, 1250);
    expect(screen.getByTestId('end-zone-light')).toHaveAttribute('x', '0');
  });

  it('fades from its full strength over its time to a fifth of it', () => {
    lightsAt(true, 1250);
    expect(Number(screen.getByTestId('end-zone-light').getAttribute('opacity'))).toBeCloseTo(0.22);
    lightsAt(true, 1550);
    expect(Number(screen.getAllByTestId('end-zone-light')[1]!.getAttribute('opacity'))).toBeCloseTo(
      0.22 * 0.6
    );
    lightsAt(true, 5000);
    expect(Number(screen.getAllByTestId('end-zone-light')[2]!.getAttribute('opacity'))).toBeCloseTo(
      0.22 * 0.2
    );
  });
});
