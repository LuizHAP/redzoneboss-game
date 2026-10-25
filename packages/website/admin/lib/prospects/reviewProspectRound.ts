import { handleSchema, prospectSchema, roundSchema } from './prospectRoundSchema';
import { MAX_ROUND } from './prospectValues';
import type { KnownProspects, RoundEntry, RoundReview } from './types';

function parse(input: string | unknown): { ok: true; value: unknown } | { ok: false } {
  if (typeof input !== 'string') return { ok: true, value: input };
  try {
    return { ok: true, value: JSON.parse(input) };
  } catch {
    return { ok: false };
  }
}

function labelOf(raw: unknown, index: number): string {
  const handle = (raw as { handle?: unknown } | null)?.handle;
  return typeof handle === 'string' && handle.trim() !== '' ? handle.trim() : `#${index + 1}`;
}

/**
 * Says what storing a round would do with each account: new, already in the pipeline, or invalid
 * with the reason. Takes the pasted text or the parsed body of the bot's request.
 */
export function reviewProspectRound(input: string | unknown, known: KnownProspects): RoundReview {
  const parsed = parse(input);
  if (!parsed.ok) return { ok: false, error: 'not_json' };
  const round = roundSchema.safeParse(parsed.value);
  if (!round.success) return { ok: false, error: 'not_a_round' };
  if (round.data.prospects.length > MAX_ROUND) return { ok: false, error: 'too_many' };

  const seenHandles = new Set<string>();
  const seenRefs = new Set<string>();
  const entries = round.data.prospects.map((raw, index): RoundEntry => {
    // A stored account stays as it is, so the rest of a later round's entry does not matter.
    const stored = handleSchema.safeParse((raw as { handle?: unknown } | null)?.handle);
    if (stored.success && known.handles.has(stored.data)) {
      return { kind: 'existing', handle: stored.data };
    }
    const prospect = prospectSchema.safeParse(raw);
    if (!prospect.success) {
      return {
        kind: 'invalid',
        handle: labelOf(raw, index),
        reason: prospect.error.issues[0]?.message ?? 'Fora do formato',
      };
    }
    const { handle, ref } = prospect.data;
    if (seenHandles.has(handle)) {
      return { kind: 'invalid', handle, reason: 'Repetido na rodada' };
    }
    seenHandles.add(handle);
    if (ref !== null && (known.refs.has(ref) || seenRefs.has(ref))) {
      return { kind: 'invalid', handle, reason: 'O link já é de outro prospecto' };
    }
    if (ref !== null) seenRefs.add(ref);
    return { kind: 'new', handle, prospect: prospect.data };
  });
  return { ok: true, round: round.data.round, entries };
}
