import { prospectFileToRound } from './prospectFileToRound';
import {
  handleSchema,
  otherProspectSchema,
  prospectSchema,
  roundSchema,
} from './prospectRoundSchema';
import { MAX_ROUND } from './prospectValues';
import type { KnownProspects, RoundEntry, RoundReview } from './types';

// The bot posts JSON; an admin may paste JSON, the Marketing's Markdown table or a CSV.
function parse(input: string | unknown): { ok: true; value: unknown } | { ok: false } {
  if (typeof input !== 'string') return { ok: true, value: input };
  try {
    return { ok: true, value: JSON.parse(input) };
  } catch {
    const file = prospectFileToRound(input);
    return file === null ? { ok: false } : { ok: true, value: file };
  }
}

function labelOf(raw: unknown, index: number): string {
  const { handle, name } = (raw ?? {}) as { handle?: unknown; name?: unknown };
  for (const label of [handle, name]) {
    if (typeof label === 'string' && label.trim() !== '') return label.trim();
  }
  return `#${index + 1}`;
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
  const seenUrlKeys = new Set<string>();
  const entries = round.data.prospects.map((raw, index): RoundEntry => {
    const channel = (raw as { channel?: unknown } | null)?.channel;
    if (channel !== undefined && channel !== 'x') {
      return reviewOffX(raw, index, known, seenHandles, seenUrlKeys);
    }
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

/** A prospect off X is the same one when its link key or its slug is stored or came before. */
function reviewOffX(
  raw: unknown,
  index: number,
  known: KnownProspects,
  seenHandles: Set<string>,
  seenUrlKeys: Set<string>
): RoundEntry {
  const prospect = otherProspectSchema.safeParse(raw);
  if (!prospect.success) {
    return {
      kind: 'invalid',
      handle: labelOf(raw, index),
      reason: prospect.error.issues[0]?.message ?? 'Fora do formato',
    };
  }
  const { handle, urlKey } = prospect.data;
  if (known.handles.has(handle) || (urlKey !== null && known.urlKeys?.has(urlKey) === true)) {
    return { kind: 'existing', handle };
  }
  if (seenHandles.has(handle) || (urlKey !== null && seenUrlKeys.has(urlKey))) {
    return { kind: 'invalid', handle, reason: 'Repetido na rodada' };
  }
  seenHandles.add(handle);
  if (urlKey !== null) seenUrlKeys.add(urlKey);
  return { kind: 'new', handle, prospect: prospect.data };
}
