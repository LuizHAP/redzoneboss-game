import { DEMO_INVALID_TEXT } from './demoCopy';
import { demoGameOf, markDemoSimulated, recordDemoAnswer } from './demoGames';
import type { DemoServed } from './types';

import { demoFinish } from '@game/server/actions/demo/demoFinish';
import type { ActionResult } from '@game/server/actions/types';

type Finished = Omit<DemoServed<typeof demoFinish>, 'situation'>;

export async function askDemoFinish(gameId: string): Promise<ActionResult<Finished>> {
  const game = demoGameOf(gameId);
  if (game === undefined) return { ok: false, error: 'invalid_input', message: DEMO_INVALID_TEXT };
  const result = await demoFinish({ gameId, situation: game.situation, snap: game.nextSnap });
  if (!result.ok) return result;
  const { situation, ...finished } = result.data;
  recordDemoAnswer(gameId, {
    situation,
    nextSnap: finished.nextSnap,
    gameState: finished.gameState,
    nextDown: {
      down: finished.gameState.down,
      distance: finished.gameState.distance,
      yardLine: finished.gameState.yardLine,
    },
    plays: [],
  });
  markDemoSimulated(gameId);
  return { ok: true, data: finished };
}
