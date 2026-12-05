import { fireEvent, screen } from '@testing-library/react';
import posthog from 'posthog-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderDemoScreen } from '@game/__tests__/mocks/demoServer/renderDemoScreen';

vi.mock('posthog-js', () => ({ default: { __loaded: true, capture: vi.fn() } }));
vi.mock(
  '@game/server/actions/demo/startDemo',
  () => import('@game/__tests__/mocks/demoServer/demoServer')
);
vi.mock(
  '@game/server/actions/demo/demoKickoff',
  () => import('@game/__tests__/mocks/demoServer/demoServer')
);
vi.mock(
  '@game/server/actions/demo/demoSnap',
  () => import('@game/__tests__/mocks/demoServer/demoServer')
);
vi.mock(
  '@game/server/actions/demo/demoFinish',
  () => import('@game/__tests__/mocks/demoServer/demoServer')
);
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const captured = () => vi.mocked(posthog.capture).mock.calls.map(([event]) => event);

describe('the events of the demo screen', { timeout: 20_000 }, () => {
  beforeEach(() => {
    vi.mocked(posthog.capture).mockClear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const method of ['log', 'warn', 'error'] as const)
      vi.mocked(console[method]).mockRestore();
  });

  it('sends nothing for pausing, a 4th-down decision or the speed, which the live game would', async () => {
    const game = await renderDemoScreen({ endsAt: 50, script: { 1: 'fourthDown' } });
    await game.throughCeremony();
    await game.advance(3_000);

    fireEvent.click(screen.getByRole('button', { name: /punt/i }));
    await game.advance(6_000);
    fireEvent.click(screen.getByRole('button', { name: /^Speed:/ }));
    await game.advance(500);

    expect(captured()).toEqual(['demo_started']);
  });

  it('sends demo_started and demo_finished for a whole demo, and none of the live screen', async () => {
    const game = await renderDemoScreen({ endsAt: 3 });
    await game.throughCeremony();

    await game.advance(12_000);
    screen.getByText('Game Final');

    expect(captured()).toEqual(['demo_started', 'demo_finished']);
    expect(vi.mocked(posthog.capture).mock.calls[1]?.[1]).toEqual({
      home_score: expect.any(Number),
      away_score: expect.any(Number),
      how: 'played',
    });
  });
});
