import type { demoFinish } from '@game/server/actions/demo/demoFinish';
import type { demoKickoff } from '@game/server/actions/demo/demoKickoff';
import type { demoSnap } from '@game/server/actions/demo/demoSnap';

export type DemoStep = 'demoKickoff' | 'demoSnap' | 'demoFinish';

export type DemoServed<Action extends (...args: never[]) => Promise<{ ok: boolean }>> = Extract<
  Awaited<ReturnType<Action>>,
  { ok: true }
>['data'];

export type DemoKickoffData = DemoServed<typeof demoKickoff>;
export type DemoSnapData = DemoServed<typeof demoSnap>;
export type DemoFinishData = DemoServed<typeof demoFinish>;

export interface DemoRequestRecord {
  action: DemoStep;
  situation: unknown;
  snap: number | undefined;
  playType?: string;
  tacticalDecision?: string;
  receivingTeam?: string;
}

export type DemoFailure = {
  ok: false;
  error: 'game_closed' | 'invalid_input' | 'not_allowed' | 'game_over' | 'failed';
  message?: string;
};

export type DemoScript = Record<number, 'routine' | 'highlight' | 'score' | 'kick' | 'fourthDown'>;
