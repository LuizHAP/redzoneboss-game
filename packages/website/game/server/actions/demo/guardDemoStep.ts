import 'server-only';

import { DEMO_MAX_SNAPS } from '@endzone/league/services/demoGame/demoGameLimits';

import { ActionRefusal } from '../actionRefusal';

import { reserveSnaps } from '@game/server/demo/demoLimits';
import { DEMO_CAP, DEMO_TOO_MANY_SNAPS } from '@game/server/demo/demoMessages';

/** Refuses a step past the demo's cap or of an address with no snaps left; otherwise reserves up to `wanted` snaps and answers how many. */
export function guardDemoStep(
  address: string,
  { playCount }: { playCount: number },
  snap: number | undefined,
  wanted: number
): number {
  if (playCount >= DEMO_MAX_SNAPS || (snap ?? 0) >= DEMO_MAX_SNAPS) {
    throw new ActionRefusal('not_allowed', DEMO_CAP);
  }
  const reserved = reserveSnaps(address, wanted);
  if (reserved < 1) throw new ActionRefusal('not_allowed', DEMO_TOO_MANY_SNAPS);
  return reserved;
}
