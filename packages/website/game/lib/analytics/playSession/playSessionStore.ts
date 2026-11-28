import type { PlaySession, PlaySessionEnd } from './types';

import type { PlayScreen } from '@/lib/analytics/playScreens';
import { trackEvent } from '@/lib/analytics/trackEvent';

export const PLAY_SESSION_IDLE_MS = 30 * 60 * 1000;

let session: PlaySession | null = null;
let currentScreen: PlayScreen = 'entry';

function isIdle(open: PlaySession, now: number): boolean {
  return now - open.lastActivityAt >= PLAY_SESSION_IDLE_MS;
}

export function notePlayActivity(now: number = Date.now()): void {
  if (session !== null && isIdle(session, now)) endPlaySession('idle', now);
  if (session === null) {
    session = {
      startedAt: now,
      lastActivityAt: now,
      gamesStarted: new Set(),
      gamesFinished: new Set(),
    };
  } else {
    session.lastActivityAt = now;
  }
}

function openSession(): PlaySession {
  if (session === null) notePlayActivity();
  return session!;
}

// By game id: a retried kickoff or a finishing snap answered again counts its game once.
export function noteGameStarted(gameId: string): void {
  openSession().gamesStarted.add(gameId);
}

export function noteGameFinished(gameId: string): void {
  openSession().gamesFinished.add(gameId);
}

export function notePlayScreen(screen: PlayScreen): void {
  currentScreen = screen;
}

export function endPlaySession(how: PlaySessionEnd, now: number = Date.now()): void {
  const ended = session;
  if (ended === null) return;
  // Cleared before sending, so a leave and an idle check that meet send one end.
  session = null;
  const endedAt = how === 'idle' ? ended.lastActivityAt : now;
  const properties = {
    duration_seconds: Math.round((endedAt - ended.startedAt) / 1000),
    games_started: ended.gamesStarted.size,
    games_finished: ended.gamesFinished.size,
    last_screen: currentScreen,
  };
  if (how === 'leave') trackEvent('session_ended', properties, { sendInstantly: true });
  else trackEvent('session_ended', properties);
}

export function endIdlePlaySession(now: number = Date.now()): void {
  if (session !== null && isIdle(session, now)) endPlaySession('idle', now);
}

export function resetPlaySessionForTest(): void {
  session = null;
  currentScreen = 'entry';
}
