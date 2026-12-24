'use server';

import { initialDemoSituation } from '@endzone/league/services/demoGame/initialDemoSituation';
import { z } from 'zod';

import { demoAction } from './demoAction';
import { ActionRefusal } from '../actionRefusal';
import type { ActionResult } from '../types';

import { takeStart } from '@game/server/demo/demoLimits';
import { DEMO_TOO_MANY } from '@game/server/demo/demoMessages';

const run = demoAction(
  z.undefined(),
  async (_input, { address }) => {
    if (!takeStart(address)) throw new ActionRefusal('not_allowed', DEMO_TOO_MANY);
    const gameId = `demo-${crypto.randomUUID()}`;
    return { gameId, situation: initialDemoSituation(gameId) };
  },
  { name: 'startDemo' }
);

export async function startDemo(): Promise<
  ActionResult<{ gameId: string; situation: ReturnType<typeof initialDemoSituation> }>
> {
  return run(undefined);
}
