import { DEMO_INVALID_TEXT } from './demoCopy';
import { demoGameOf, recordDemoAnswer } from './demoGames';
import { savedKickoffOf } from './savedPlaysOf';
import type { DemoServed } from './types';

import { demoKickoff } from '@game/server/actions/demo/demoKickoff';
import type { ActionResult } from '@game/server/actions/types';

type Kickoff = Omit<DemoServed<typeof demoKickoff>, 'situation'>;

export async function askDemoKickoff(
  gameId: string,
  receivingTeam: 'home' | 'away',
  snap: number | null
): Promise<ActionResult<Kickoff>> {
  const game = demoGameOf(gameId);
  if (game === undefined) return { ok: false, error: 'invalid_input', message: DEMO_INVALID_TEXT };
  const result = await demoKickoff({
    gameId,
    situation: game.situation,
    receivingTeam,
    ...(snap === null ? {} : { snap }),
  });
  if (!result.ok) return result;
  const { situation, ...kicked } = result.data;
  recordDemoAnswer(gameId, {
    situation,
    nextSnap: kicked.nextSnap,
    gameState: kicked.gameState,
    nextDown: {
      down: kicked.gameState.down,
      distance: kicked.gameState.distance,
      yardLine: kicked.gameState.yardLine,
      ...(kicked.gameState.fieldPosition === undefined
        ? {}
        : { fieldPosition: kicked.gameState.fieldPosition }),
    },
    plays: [savedKickoffOf(kicked.kickoff, game)],
  });
  return { ok: true, data: kicked };
}
