import { act, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PlaySessionTracker } from './playSessionTracker';

import { playSnap, servedPlay } from '@game/__tests__/mocks/gameActions';
import { resetPlaySessionForTest } from '@game/lib/analytics/playSession/playSessionStore';
import { requestSnap } from '@game/lib/gamePlay/requestSnap';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/server/actions/games/playSnap', () => import('@game/__tests__/mocks/gameActions'));
vi.mock('@game/server/actions/watch/watchSnap', () => ({ watchSnap: vi.fn() }));
const route = { pathname: '/play/roster' };
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  usePathname: () => route.pathname,
}));

const MINUTE = 60_000;

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
}

beforeEach(() => {
  vi.useFakeTimers();
  resetPlaySessionForTest();
  vi.mocked(trackEvent).mockReset();
  route.pathname = '/play/roster';
  setVisibility('visible');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the tracker of a visit to the game', () => {
  it('ends the visit as the page goes away, on the screen it was on', () => {
    render(<PlaySessionTracker />);

    fireEvent.pointerDown(window);
    vi.advanceTimersByTime(12_000);
    fireEvent(window, new Event('pagehide'));

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith(
      'session_ended',
      { duration_seconds: 12, games_started: 0, games_finished: 0, last_screen: 'roster' },
      { sendInstantly: true }
    );
  });

  it('ends the visit after 30 minutes with no activity', () => {
    render(<PlaySessionTracker />);

    fireEvent.keyDown(window);
    vi.advanceTimersByTime(30 * MINUTE);

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('session_ended', expect.any(Object));
  });

  it('counts a scroll and the tab coming back into view as activity', () => {
    render(<PlaySessionTracker />);

    fireEvent.scroll(window);
    vi.advanceTimersByTime(20 * MINUTE);
    setVisibility('hidden');
    fireEvent(document, new Event('visibilitychange'));
    vi.advanceTimersByTime(5 * MINUTE);
    setVisibility('visible');
    fireEvent(document, new Event('visibilitychange'));
    vi.advanceTimersByTime(20 * MINUTE);

    expect(trackEvent).not.toHaveBeenCalled();
    fireEvent(window, new Event('pagehide'));
    expect(trackEvent).toHaveBeenCalledWith(
      'session_ended',
      expect.objectContaining({ duration_seconds: 45 * 60 }),
      { sendInstantly: true }
    );
  });

  it('keeps the visit going while a live game plays in a visible tab', async () => {
    playSnap.mockResolvedValue(servedPlay({ gameState: { isCompleted: false }, replayed: false }));
    render(<PlaySessionTracker />);

    fireEvent.pointerDown(window);
    for (let elapsed = 0; elapsed < 40 * MINUTE; elapsed += 20_000) {
      await act(async () => {
        await requestSnap({ gameId: 'g1', playType: 'auto', tacticalDecision: undefined, snap: 1 });
        vi.advanceTimersByTime(20_000);
      });
    }

    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('ends the visit when the game is left for another part of the site', () => {
    const { unmount } = render(<PlaySessionTracker />);

    fireEvent.touchStart(window);
    unmount();

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('session_ended', expect.any(Object), {
      sendInstantly: true,
    });
  });

  it('sends nothing for a mount and unmount with no activity, as development mounts twice', () => {
    const { unmount } = render(
      <StrictMode>
        <PlaySessionTracker />
      </StrictMode>
    );

    unmount();

    expect(trackEvent).not.toHaveBeenCalled();
  });
});
