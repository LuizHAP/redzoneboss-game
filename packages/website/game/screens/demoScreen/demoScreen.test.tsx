import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoSituationFor } from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { renderDemoScreen } from '@game/__tests__/mocks/demoServer/renderDemoScreen';
import { advanceWeek } from '@game/server/actions/season/advanceWeek';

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
vi.mock('@game/server/actions/season/advanceWeek', () => ({ advanceWeek: vi.fn() }));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

// The demo has no account: a session, a franchise or a career asked for is a failure.
const NO_SESSION = 'the demo asked for a session';
vi.mock('@game/lib/auth', () => ({
  useAuth: () => {
    throw new Error(NO_SESSION);
  },
}));
vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => {
    throw new Error(NO_SESSION);
  },
}));
vi.mock('@game/lib/career/careerProvider', () => ({
  useCareer: () => {
    throw new Error(NO_SESSION);
  },
  useOptionalCareer: () => {
    throw new Error(NO_SESSION);
  },
  usePublishCareerHub: () => {
    throw new Error(NO_SESSION);
  },
}));

describe('the demo screen', { timeout: 20_000 }, () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const method of ['log', 'warn', 'error'] as const)
      vi.mocked(console[method]).mockRestore();
  });

  it('prepares the demo, then shows the live game under the demo banner, with no session', async () => {
    const game = await renderDemoScreen();
    expect(screen.getByText('Preparando a demo...')).toBeInTheDocument();

    await game.advance(100);

    expect(screen.queryByText('Preparando a demo...')).not.toBeInTheDocument();
    expect(screen.getByTestId('live-game-broadcast')).toBeInTheDocument();
    expect(screen.getByTestId('demo-banner')).toHaveTextContent('Demo · 1 quarto contra a IA');
    expect(screen.queryByText(/login|entrar|franchise/i)).not.toBeInTheDocument();
  });

  it('runs the coin toss and the kickoff, asking the server with the situation it holds', async () => {
    const game = await renderDemoScreen();

    await game.throughCeremony();

    expect(game.server.requests[0]).toMatchObject({
      action: 'demoKickoff',
      snap: 0,
      situation: demoSituationFor(0),
    });
  });

  it('asks the server for each snap, with the situation the last answer gave', async () => {
    const game = await renderDemoScreen({ endsAt: 50 });
    await game.throughCeremony();

    await game.advance(3_000);

    const snaps = game.server.snaps();
    expect(snaps.length).toBeGreaterThan(1);
    expect(snaps.map((request) => request.snap)).toEqual(snaps.map((_, index) => index + 1));
    expect(snaps[1]?.situation).toMatchObject({ playCount: 2 });
  });

  it('holds the game at the visitor 4th down, and sends Punt as a punt', async () => {
    const game = await renderDemoScreen({ endsAt: 50, script: { 1: 'fourthDown' } });
    await game.throughCeremony();
    await game.advance(3_000);
    const before = game.server.snaps().length;

    fireEvent.click(screen.getByRole('button', { name: /punt/i }));
    await game.advance(6_000);

    const snaps = game.server.snaps();
    expect(snaps.length).toBeGreaterThan(before);
    expect(snaps[before]).toMatchObject({ playType: 'punt', tacticalDecision: 'punt' });
  });

  it('plays the rest of the quarter on the server when the visitor simulates to the end', async () => {
    const game = await renderDemoScreen({ endsAt: 50 });
    await game.throughCeremony();

    fireEvent.click(screen.getByRole('button', { name: 'FAST SIM' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate' }));
    await game.advance(12_000);

    expect(game.server.requests.some((request) => request.action === 'demoFinish')).toBe(true);
    expect(screen.getByText('Game Final')).toBeInTheDocument();
  });

  it('ends on the last snap in quarter 1, with the score on the final', async () => {
    const game = await renderDemoScreen({ endsAt: 3 });
    await game.throughCeremony();

    await game.advance(12_000);

    expect(screen.getByText('Game Final')).toBeInTheDocument();
    expect(screen.queryByText(/Q2|2nd/)).not.toBeInTheDocument();
  });

  it('lets the server call the plays once the visitor turns the coach on at a 4th down', async () => {
    const game = await renderDemoScreen({ endsAt: 50, script: { 1: 'fourthDown' } });
    await game.throughCeremony();
    await game.advance(3_000);
    const before = game.server.snaps().length;

    fireEvent.click(screen.getByRole('button', { name: /let ai decide for me/i }));
    await game.advance(4_000);

    const after = game.server.snaps().slice(before);
    expect(after.length).toBeGreaterThan(1);
    expect(after.every((request) => request.playType === 'auto')).toBe(true);
  });

  it('ends with the invite in place of the advance button, and never advances a week', async () => {
    const game = await renderDemoScreen({ endsAt: 3 });
    await game.throughCeremony();

    await game.advance(12_000);

    expect(screen.getByRole('link', { name: 'Criar conta para continuar' })).toHaveAttribute(
      'href',
      '/play/signup?utm_source=demo'
    );
    expect(screen.getByRole('button', { name: 'Jogar de novo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue to Next Week/ })).not.toBeInTheDocument();
    expect(advanceWeek).not.toHaveBeenCalled();
  });

  it('shows the notice with the message and no live game when the start is refused', async () => {
    const game = await renderDemoScreen({
      refuseStart: {
        ok: false,
        error: 'not_allowed',
        message: 'Muitas demos começaram deste endereço',
      },
    });

    await game.advance(100);

    expect(screen.getByRole('alert')).toHaveTextContent('Muitas demos começaram deste endereço.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(screen.queryByTestId('live-game-broadcast')).not.toBeInTheDocument();
    expect(game.server.requests).toEqual([]);
  });
});
