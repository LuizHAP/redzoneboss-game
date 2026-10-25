import 'server-only';

import type { Database } from '@endzone/database/types';

import { reviewProspectRound } from '@admin/lib/prospects/reviewProspectRound';
import type { RoundOutcome, RoundReview } from '@admin/lib/prospects/types';
import { readKnownProspects } from '@admin/server/data/readKnownProspects';
import { storeProspects } from '@admin/server/data/storeProspects';

/** Reviews a round against the stored pipeline and stores its new accounts. */
export async function addProspectRound(
  db: Database,
  input: string | unknown,
  origin: { source: 'paste' | 'bot'; addedBy: string | null }
): Promise<Extract<RoundReview, { ok: false }> | ({ ok: true } & RoundOutcome)> {
  const review = reviewProspectRound(input, await readKnownProspects(db));
  if (!review.ok) return review;
  const fresh = review.entries.flatMap((entry) => (entry.kind === 'new' ? [entry.prospect] : []));
  const added = await storeProspects(db, fresh, { round: review.round, ...origin });
  return {
    ok: true,
    added,
    existing: [
      ...review.entries.flatMap((entry) => (entry.kind === 'existing' ? [entry.handle] : [])),
      ...fresh.map(({ handle }) => handle).filter((handle) => !added.includes(handle)),
    ],
    invalid: review.entries.flatMap((entry) =>
      entry.kind === 'invalid' ? [{ handle: entry.handle, reason: entry.reason }] : []
    ),
  };
}
