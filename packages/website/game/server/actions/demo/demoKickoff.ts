'use server';

import type { DemoKickedOff } from '@endzone/league/services/demoGame/types';
import type { z } from 'zod';

import { demoAction } from './demoAction';
import { demoKickoffInput } from './demoInputs';
import { guardDemoStep } from './guardDemoStep';
import { liveChange } from '../games/liveChange';
import type { ActionResult } from '../types';

import { demoFacade } from '@game/server/demo/demoFacade';
import { refundSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoKickoffInput,
  async (input, { address }) => {
    guardDemoStep(address, input.situation, input.snap, 1);
    try {
      return await liveChange(() => demoFacade().playOpeningKickoff(input));
    } catch (error) {
      refundSnaps(address, 1);
      throw error;
    }
  },
  { name: 'demoKickoff' }
);

export async function demoKickoff(
  input: z.input<typeof demoKickoffInput>
): Promise<ActionResult<DemoKickedOff>> {
  return run(input);
}
