'use server';

import { DEMO_MAX_SNAPS } from '@endzone/league/services/demoGame/demoGameLimits';
import type { DemoFinished } from '@endzone/league/services/demoGame/types';
import type { z } from 'zod';

import { demoAction } from './demoAction';
import { demoFinishInput } from './demoInputs';
import { guardDemoStep } from './guardDemoStep';
import { liveChange } from '../games/liveChange';
import type { ActionResult } from '../types';

import { demoFacade } from '@game/server/demo/demoFacade';
import { snapsLeft, takeSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoFinishInput,
  async (input, { address }) => {
    guardDemoStep(address, input.situation, input.snap);
    const maxPlays = Math.min(DEMO_MAX_SNAPS - input.situation.playCount, snapsLeft(address));
    const from = input.snap ?? input.situation.playCount;
    const finished = await liveChange(() => demoFacade().finishQuarter({ ...input, maxPlays }));
    takeSnaps(address, finished.nextSnap - from);
    return finished;
  },
  { name: 'demoFinish' }
);

export async function demoFinish(
  input: z.input<typeof demoFinishInput>
): Promise<ActionResult<DemoFinished>> {
  return run(input);
}
