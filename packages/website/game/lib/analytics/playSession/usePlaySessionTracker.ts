'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { lastScreenOf } from './lastScreenOf';
import {
  endIdlePlaySession,
  endPlaySession,
  notePlayActivity,
  notePlayScreen,
} from './playSessionStore';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;
const IDLE_CHECK_MS = 60 * 1000;
// Capture catches the scroll of any element, which does not bubble up to the window.
const LISTENER = { passive: true, capture: true };

export function usePlaySessionTracker(): void {
  const pathname = usePathname();

  useEffect(() => {
    notePlayScreen(lastScreenOf(pathname ?? ''));
  }, [pathname]);

  useEffect(() => {
    const active = () => notePlayActivity();
    const shown = () => {
      if (document.visibilityState === 'visible') notePlayActivity();
    };
    const leave = () => endPlaySession('leave');
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, active, LISTENER);
    document.addEventListener('visibilitychange', shown);
    window.addEventListener('pagehide', leave);
    const idleCheck = setInterval(() => endIdlePlaySession(), IDLE_CHECK_MS);

    return () => {
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, active, LISTENER);
      document.removeEventListener('visibilitychange', shown);
      window.removeEventListener('pagehide', leave);
      clearInterval(idleCheck);
      endPlaySession('leave');
    };
  }, []);
}
