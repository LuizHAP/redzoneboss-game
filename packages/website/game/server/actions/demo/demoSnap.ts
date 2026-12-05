'use server';

import type { DemoPlayed } from '@endzone/league/services/demoGame/types';
import type { z } from 'zod';

import { demoAction } from './demoAction';
import { demoSnapInput } from './demoInputs';
import { guardDemoStep } from './guardDemoStep';
import { liveChange } from '../games/liveChange';
import type { ActionResult } from '../types';

import { demoFacade } from '@game/server/demo/demoFacade';
import { takeSnaps } from '@game/server/demo/demoLimits';

const run = demoAction(
  demoSnapInput,
  async (input, { address }) => {
    guardDemoStep(address, input.situation, input.snap);
    const played = await liveChange(() => demoFacade().playOneSnap(input));
    takeSnaps(address, 1);
    return played;
  },
  { name: 'demoSnap' }
);

export async function demoSnap(
  input: z.input<typeof demoSnapInput>
): Promise<ActionResult<DemoPlayed>> {
  return run(input);
}
