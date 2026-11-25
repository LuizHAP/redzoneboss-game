import { SUPABASE_POLL_MS, SUPABASE_WAIT_LIMIT_MS } from './limits';
import { shortSha } from './shortSha';
import type { ShipDeps, StepResult } from './types';

const PASSING = ['success', 'skipped', 'neutral'];

export async function waitForSupabaseCheck(
  mergeSha: string,
  pullRequest: number,
  deps: ShipDeps
): Promise<StepResult<undefined>> {
  const short = shortSha(mergeSha);
  const start = deps.clock.now();
  for (;;) {
    const check = await deps.github.readSupabaseCheck(mergeSha);
    if (check?.status === 'completed') {
      if (PASSING.includes(check.conclusion)) {
        deps.log(`Supabase Preview passed on ${short}.`);
        return { ok: true, value: undefined };
      }
      return {
        ok: false,
        stop: {
          step: 'Supabase check',
          reason: `Supabase Preview on ${short} finished as ${check.conclusion}.`,
          next: `The migrations did not apply. See docs/DATABASE_MIGRATIONS.md, fix main, then yarn ship ${pullRequest} again.`,
        },
      };
    }
    if (deps.clock.now() - start >= SUPABASE_WAIT_LIMIT_MS) {
      return {
        ok: false,
        stop: {
          step: 'Supabase check',
          reason:
            check === undefined
              ? `Supabase Preview has not reported on ${short} after 10 minutes.`
              : `Supabase Preview on ${short} was still ${check.status} after 10 minutes.`,
          next: `Check the GitHub integration (docs/DATABASE_MIGRATIONS.md), then yarn ship ${pullRequest} again.`,
        },
      };
    }
    deps.log(
      `Waiting for the Supabase Preview check on ${short} (${check?.status ?? 'not reported yet'})`
    );
    await deps.clock.wait(SUPABASE_POLL_MS);
  }
}
