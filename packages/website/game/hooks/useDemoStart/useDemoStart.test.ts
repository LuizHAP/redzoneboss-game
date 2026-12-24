import { renderHook, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDemoStart } from './useDemoStart';

import { demoSituationFor } from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { DEMO_INVALID_TEXT } from '@game/lib/demoGame/demoCopy';
import { isDemoGame } from '@game/lib/demoGame/demoGames';
import type { DemoTeamsFile } from '@game/lib/demoGame/types';
import { startDemo } from '@game/server/actions/demo/startDemo';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@game/server/actions/demo/startDemo', () => ({ startDemo: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const teams = {
  homeTeam: { id: 'team-kc' },
  awayTeam: { id: 'team-phi' },
} as unknown as DemoTeamsFile;

const ok = { ok: true as const, data: { gameId: 'demo-1', situation: demoSituationFor(0) } };

describe('useDemoStart', () => {
  beforeEach(() => {
    vi.mocked(startDemo).mockReset();
    vi.mocked(trackEvent).mockClear();
  });

  it('starts one demo on mount, also under StrictMode', async () => {
    vi.mocked(startDemo).mockResolvedValue(ok);

    const { result } = renderHook(() => useDemoStart(teams), { wrapper: StrictMode });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(startDemo).toHaveBeenCalledTimes(1);
  });

  it('registers the game before the state is ready', async () => {
    vi.mocked(startDemo).mockResolvedValue(ok);
    const registeredWhenReady: boolean[] = [];

    const { result } = renderHook(() => {
      const start = useDemoStart(teams);
      if (start.state === 'ready') registeredWhenReady.push(isDemoGame(start.started.gameId));
      return start;
    });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(registeredWhenReady.length).toBeGreaterThan(0);
    expect(registeredWhenReady.every(Boolean)).toBe(true);
  });

  it('ends the game when the screen goes away', async () => {
    vi.mocked(startDemo).mockResolvedValue(ok);
    const { result, unmount } = renderHook(() => useDemoStart(teams));
    await waitFor(() => expect(result.current.state).toBe('ready'));

    unmount();

    expect(isDemoGame('demo-1')).toBe(false);
  });

  it('is refused with the message of a refused start and registers nothing', async () => {
    vi.mocked(startDemo).mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Muitas demos começaram deste endereço',
    });

    const { result } = renderHook(() => useDemoStart(teams));

    await waitFor(() => expect(result.current.state).toBe('refused'));
    expect(result.current).toEqual({
      state: 'refused',
      message: 'Muitas demos começaram deste endereço',
    });
    expect(isDemoGame('demo-1')).toBe(false);
  });

  it('is refused with the invalid-demo text when the server cannot be reached', async () => {
    vi.mocked(startDemo).mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useDemoStart(teams));

    await waitFor(() => expect(result.current.state).toBe('refused'));
    expect(result.current).toEqual({ state: 'refused', message: DEMO_INVALID_TEXT });
  });

  it('sends demo_started once when the server answers, also under StrictMode', async () => {
    vi.mocked(startDemo).mockResolvedValue(ok);

    const { result } = renderHook(() => useDemoStart(teams), { wrapper: StrictMode });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_started');
  });

  it('sends nothing for a refused start', async () => {
    vi.mocked(startDemo).mockResolvedValue({ ok: false, error: 'not_allowed', message: 'No' });

    const { result } = renderHook(() => useDemoStart(teams));

    await waitFor(() => expect(result.current.state).toBe('refused'));
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
