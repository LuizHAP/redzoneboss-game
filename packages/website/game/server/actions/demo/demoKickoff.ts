'use server';

import type { DemoKickedOff } from '@endzone/league/services/demoGame/types';
import type { z } from 'zod';

import { demoAction } from './demoAction';
import { demoKickoffInput } from './demoInputs';
import { guardDemoStep } from './guardDemoStep';
import { liveChange } from '../games/liveChange';
import type { ActionResult } from '../types';

import { demoFacade } from '@game/server/demo/demoFacade';
import { takeSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoKickoffInput,
  async (input, { address }) => {
    guardDemoStep(address, input.situation, input.snap);
    const kicked = await liveChange(() => demoFacade().playOpeningKickoff(input));
    takeSnaps(address, 1);
    return kicked;
  },
  { name: 'demoKickoff' }
);

export async function demoKickoff(
  input: z.input<typeof demoKickoffInput>
): Promise<ActionResult<DemoKickedOff>> {
  return run(input);
}
