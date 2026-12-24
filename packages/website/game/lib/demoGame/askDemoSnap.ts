import { DEMO_INVALID_TEXT } from './demoCopy';
import { demoGameOf, recordDemoAnswer } from './demoGames';
import { savedPlaysOf } from './savedPlaysOf';
import type { DemoServed } from './types';

import { demoSnap } from '@game/server/actions/demo/demoSnap';
import type { ActionResult } from '@game/server/actions/types';

type Played = Omit<DemoServed<typeof demoSnap>, 'situation'>;

interface DemoSnapRequest {
  gameId: string;
  playType: 'auto' | 'run' | 'pass' | 'punt' | 'field_goal';
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;
  snap: number | null;
}

// The demo offers the live screen's own calls; anything else is the server's to call.
const offered = (playType: DemoSnapRequest['playType']) =>
  playType === 'punt' || playType === 'field_goal' ? playType : 'auto';

export async function askDemoSnap({
  gameId,
  playType,
  tacticalDecision,
  snap,
}: DemoSnapRequest): Promise<ActionResult<Played>> {
  const game = demoGameOf(gameId);
  if (game === undefined) return { ok: false, error: 'invalid_input', message: DEMO_INVALID_TEXT };
  const result = await demoSnap({
    gameId,
    situation: game.situation,
    playType: offered(playType),
    ...(tacticalDecision === undefined ? {} : { tacticalDecision }),
    ...(snap === null ? {} : { snap }),
  });
  if (!result.ok) return result;
  const { situation, ...played } = result.data;
  recordDemoAnswer(gameId, {
    situation,
    nextSnap: played.nextSnap,
    gameState: played.gameState,
    nextDown: played.nextDown,
    plays: savedPlaysOf(played.play, played.followUps, game),
  });
  return { ok: true, data: played };
}
