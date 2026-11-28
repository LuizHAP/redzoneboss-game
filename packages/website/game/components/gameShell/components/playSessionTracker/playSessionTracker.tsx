'use client';

import { usePlaySessionTracker } from '@game/lib/analytics/playSession/usePlaySessionTracker';

export function PlaySessionTracker() {
  usePlaySessionTracker();
  return null;
}
