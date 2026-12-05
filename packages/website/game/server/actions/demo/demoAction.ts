import 'server-only';

import type { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import type { ActionResult } from '../types';

import { demoClientAddress } from '@game/server/demo/demoClientAddress';
import { demoGate } from '@game/server/demo/demoGate';
import { DEMO_CLOSED, DEMO_INVALID } from '@game/server/demo/demoMessages';

interface DemoContext {
  address: string;
}

// A Server Action's thrown error reaches the browser without its message in production, so every
// expected failure is a result the screen can act on.
export function demoAction<Schema extends z.ZodType, Data>(
  schema: Schema,
  change: (input: z.output<Schema>, context: DemoContext) => Promise<Data>,
  options: { name: string }
): (input: z.input<Schema>) => Promise<ActionResult<Data>> {
  return async (input) => {
    const started = performance.now();
    const result = await answerOf(schema, change, input);
    console.log(
      `[demo-action] ${JSON.stringify({
        action: options.name,
        ms: Math.round(performance.now() - started),
        outcome: result.ok ? 'ok' : result.error,
      })}`
    );
    return result;
  };
}

async function answerOf<Schema extends z.ZodType, Data>(
  schema: Schema,
  change: (input: z.output<Schema>, context: DemoContext) => Promise<Data>,
  input: z.input<Schema>
): Promise<ActionResult<Data>> {
  if (!(await demoGate())) {
    return { ok: false, error: 'game_closed', message: DEMO_CLOSED };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return new ActionRefusal('invalid_input', DEMO_INVALID).toFailure();
  }
  try {
    return { ok: true, data: await change(parsed.data, { address: await demoClientAddress() }) };
  } catch (error) {
    if (error instanceof ActionRefusal) return error.toFailure();
    console.error('[demoAction] The step failed:', error);
    return { ok: false, error: 'failed' };
  }
}
