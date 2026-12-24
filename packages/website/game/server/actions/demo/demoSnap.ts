'use server';

import type { DemoPlayed } from '@endzone/league/services/demoGame/types';
import type { z } from 'zod';

import { demoAction } from './demoAction';
import { demoSnapInput } from './demoInputs';
import { guardDemoStep } from './guardDemoStep';
import { liveChange } from '../games/liveChange';
import type { ActionResult } from '../types';

import { demoFacade } from '@game/server/demo/demoFacade';
import { refundSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoSnapInput,
  async (input, { address }) => {
    guardDemoStep(address, input.situation, input.snap, 1);
    try {
      return await liveChange(() => demoFacade().playOneSnap(input));
    } catch (error) {
      refundSnaps(address, 1);
      throw error;
    }
  },
  { name: 'demoSnap' }
);

export async function demoSnap(
  input: z.input<typeof demoSnapInput>
): Promise<ActionResult<DemoPlayed>> {
  return run(input);
}
