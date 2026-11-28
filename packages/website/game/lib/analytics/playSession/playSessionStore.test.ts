import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endIdlePlaySession,
  endPlaySession,
  noteGameFinished,
  noteGameStarted,
  notePlayActivity,
  notePlayScreen,
  resetPlaySessionForTest,
} from './playSessionStore';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const T0 = 1_700_000_000_000;
const SECOND = 1000;
const MINUTE = 60 * SECOND;

const propertiesSent = (call: number) => (vi.mocked(trackEvent).mock.calls[call] as unknown[])[1];

beforeEach(() => {
  resetPlaySessionForTest();
  vi.mocked(trackEvent).mockReset();
});

describe('a visit to the game', () => {
  it('sends nothing when it saw no activity', () => {
    endPlaySession('leave', T0);
    endIdlePlaySession(T0 + 60 * MINUTE);

    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('ends on leaving, with its length and the last screen, sent as the page closes', () => {
    notePlayScreen('dashboard');
    notePlayActivity(T0);
    notePlayScreen('roster');

    endPlaySession('leave', T0 + 95 * SECOND);

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith(
      'session_ended',
      { duration_seconds: 95, games_started: 0, games_finished: 0, last_screen: 'roster' },
      { sendInstantly: true }
    );
  });

  it('ends after 30 idle minutes, lasting up to its last activity, and only once', () => {
    notePlayActivity(T0);
    notePlayActivity(T0 + 60 * SECOND);

    endIdlePlaySession(T0 + 60 * SECOND + 29 * MINUTE);
    expect(trackEvent).not.toHaveBeenCalled();
    endIdlePlaySession(T0 + 60 * SECOND + 30 * MINUTE);
    endPlaySession('leave', T0 + 60 * SECOND + 31 * MINUTE);

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('session_ended', {
      duration_seconds: 60,
      games_started: 0,
      games_finished: 0,
      last_screen: 'entry',
    });
  });

  it('starts a new visit on activity after an idle end, which sends its own end', () => {
    notePlayActivity(T0);
    endIdlePlaySession(T0 + 30 * MINUTE);
    notePlayActivity(T0 + 40 * MINUTE);

    endPlaySession('leave', T0 + 42 * MINUTE);

    expect(trackEvent).toHaveBeenCalledTimes(2);
    expect(propertiesSent(1)).toEqual(expect.objectContaining({ duration_seconds: 120 }));
  });

  it('sends one end when leaving and the idle check meet at the same instant', () => {
    notePlayActivity(T0);

    endIdlePlaySession(T0 + 30 * MINUTE);
    endPlaySession('leave', T0 + 30 * MINUTE);

    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it('ends the idle visit first when activity comes back after 31 minutes with no check', () => {
    notePlayActivity(T0);
    notePlayActivity(T0 + 10 * SECOND);
    notePlayActivity(T0 + 10 * SECOND + 31 * MINUTE);
    noteGameStarted('g1');

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith(
      'session_ended',
      expect.objectContaining({ duration_seconds: 10, games_started: 0 })
    );

    endPlaySession('leave', T0 + 10 * SECOND + 33 * MINUTE);
    expect(propertiesSent(1)).toEqual(
      expect.objectContaining({ duration_seconds: 120, games_started: 1 })
    );
  });

  it('counts the games started and finished in it, each game once', () => {
    notePlayActivity(T0);
    noteGameStarted('g1');
    noteGameStarted('g1');
    noteGameFinished('g1');
    noteGameFinished('g1');

    endPlaySession('leave', T0 + 10 * MINUTE);

    expect(trackEvent).toHaveBeenCalledWith(
      'session_ended',
      expect.objectContaining({ games_started: 1, games_finished: 1 }),
      { sendInstantly: true }
    );
  });

  it('counts different games apart', () => {
    notePlayActivity(T0);
    noteGameStarted('g1');
    noteGameStarted('g2');
    noteGameFinished('g1');

    endPlaySession('leave', T0 + 10 * MINUTE);

    expect(propertiesSent(0)).toEqual(
      expect.objectContaining({ games_started: 2, games_finished: 1 })
    );
  });
});
