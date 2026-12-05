import 'server-only';

import { DEMO_MAX_SNAPS } from '@endzone/league/services/demoGame/demoGameLimits';

import { ActionRefusal } from '../actionRefusal';

import { snapsLeft } from '@game/server/demo/demoLimits';
import { DEMO_CAP, DEMO_TOO_MANY_SNAPS } from '@game/server/demo/demoMessages';

/** Refuses a step of a demo past its cap, or of an address with no snaps left, before it runs. */
export function guardDemoStep(
  address: string,
  { playCount }: { playCount: number },
  snap: number | undefined
): void {
  if (playCount >= DEMO_MAX_SNAPS || (snap ?? 0) >= DEMO_MAX_SNAPS) {
    throw new ActionRefusal('not_allowed', DEMO_CAP);
  }
  if (snapsLeft(address) < 1) throw new ActionRefusal('not_allowed', DEMO_TOO_MANY_SNAPS);
}
