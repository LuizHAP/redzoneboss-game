import 'server-only';

import { ApiError } from '@endzone/league/errors/apiError';
import { CareerBusyError } from '@endzone/league/errors/careerBusyError';
import { refresh } from 'next/cache';
import type { z } from 'zod';

import { ActionRefusal } from './actionRefusal';
import type { ActionResult, PlayerActionOptions } from './types';

import { healOverdueLeagueWeek } from '@game/server/league/healOverdueLeagueWeek';
import type { VerifiedPlayer } from '@game/server/session/types';
import { verifyPlayer } from '@game/server/session/verifyPlayer';
import { countQueries, type QueryCount } from '@game/server/telemetry/queryCount';

import { isGameOpen } from '@/lib/gameAvailability';
import { leagueRefusalMessage } from '@/lib/leagues/leagueMessages';

const CAREER_DISMISSED = 'You were dismissed: pick an offer first';
const CAREER_BUSY = 'Your career is being updated, try again in a few minutes';

// A Server Action's thrown error reaches the browser without its message in production, so every
// expected failure is a result the screen can act on.
export function playerAction<Schema extends z.ZodType, Data>(
  schema: Schema,
  change: (player: VerifiedPlayer, input: z.output<Schema>) => Promise<Data>,
  options: PlayerActionOptions = {}
): (input: z.input<Schema>) => Promise<ActionResult<Data>> {
  const answer = answerOf(schema, change, options);
  // One line per answer, for reading a real session's times from the function logs.
  return async (input) => {
    const started = performance.now();
    const count: QueryCount = { queries: 0 };
    const result = await countQueries(count, () => answer(input));
    console.log(
      `[game-action] ${JSON.stringify({
        action: options.name ?? 'action',
        ms: Math.round(performance.now() - started),
        queries: count.queries,
        outcome: result.ok ? 'ok' : result.error,
      })}`
    );
    return result;
  };
}

function answerOf<Schema extends z.ZodType, Data>(
  schema: Schema,
  change: (player: VerifiedPlayer, input: z.output<Schema>) => Promise<Data>,
  options: PlayerActionOptions
): (input: z.input<Schema>) => Promise<ActionResult<Data>> {
  return async (input) => {
    const [open, player] = await Promise.all([isGameOpen(), verifyPlayer()]);
    const gated = options.ungated !== true;
    if (gated && !open && player?.invited !== true && player?.admin !== true) {
      return { ok: false, error: 'game_closed' };
    }
    if (player === null) {
      return { ok: false, error: 'not_signed_in' };
    }
    if (gated && options.allowBusy !== true && player.career?.fastForwarding === true) {
      return { ok: false, error: 'career_busy', message: CAREER_BUSY };
    }
    if (player.career?.dismissed === true && options.allowDismissed !== true) {
      return { ok: false, error: 'career_dismissed', message: CAREER_DISMISSED };
    }
    const league = player.career?.league;
    if (options.soloOnly === true && league !== undefined) {
      return new ActionRefusal('not_allowed', leagueRefusalMessage('solo_only')).toFailure();
    }
    if (league?.deadlineAt != null && Date.parse(league.deadlineAt) <= Date.now()) {
      await healOverdueLeagueWeek(league);
    }
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return new ActionRefusal('invalid_input', parsed.error.issues[0]?.message).toFailure();
    }
    try {
      const data = await change(player, parsed.data);
      if (options.refreshes !== false) {
        refresh();
      }
      return { ok: true, data };
    } catch (error) {
      if (error instanceof ActionRefusal) {
        return error.toFailure();
      }
      // The league's rules answer a request they turn down with a 4xx ApiError.
      if (error instanceof CareerBusyError) {
        return { ok: false, error: 'career_busy', message: CAREER_BUSY };
      }
      if (error instanceof ApiError && error.statusCode < 500) {
        const refusal = error.statusCode === 400 ? 'invalid_input' : 'not_allowed';
        return new ActionRefusal(refusal, error.message).toFailure();
      }
      console.error('[playerAction] The change failed:', error);
      return { ok: false, error: 'failed' };
    }
  };
}
