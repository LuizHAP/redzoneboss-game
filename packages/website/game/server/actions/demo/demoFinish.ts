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
import { refundSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoFinishInput,
  async (input, { address }) => {
    const toCap = DEMO_MAX_SNAPS - input.situation.playCount;
    const reserved = guardDemoStep(address, input.situation, input.snap, toCap);
    const from = input.snap ?? input.situation.playCount;
    try {
      const finished = await liveChange(() =>
        demoFacade().finishQuarter({ ...input, maxPlays: reserved })
      );
      refundSnaps(address, reserved - (finished.nextSnap - from));
      return finished;
    } catch (error) {
      refundSnaps(address, reserved);
      throw error;
    }
  },
  { name: 'demoFinish' }
);

export async function demoFinish(
  input: z.input<typeof demoFinishInput>
): Promise<ActionResult<DemoFinished>> {
  return run(input);
}
