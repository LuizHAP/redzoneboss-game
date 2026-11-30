import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayCaption } from './playCaption';

import { AWAY, HOME } from '@game/__tests__/mocks/liveGameHarness/liveGameHarness';

describe('the play caption', () => {
  it('keeps the guided game step on its empty place before the first play', () => {
    const { container } = render(<PlayCaption caption={null} homeTeam={HOME} awayTeam={AWAY} />);

    expect(container.querySelector('p')).toHaveAttribute('data-guided-game-target', 'play_call');
  });
});
