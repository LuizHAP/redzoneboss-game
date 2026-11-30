import type { z } from 'zod';

import type { otherProspectSchema, prospectSchema } from './prospectRoundSchema';
import type {
  PROSPECT_BANDS,
  PROSPECT_CHANNELS,
  PROSPECT_KINDS,
  PROSPECT_STATUSES,
} from './prospectValues';

export type ProspectChannel = (typeof PROSPECT_CHANNELS)[number];
export type ProspectKind = (typeof PROSPECT_KINDS)[number];
export type ProspectBand = (typeof PROSPECT_BANDS)[number];
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number];

/** One account of a round, checked and cleaned. */
export type ProspectInput = z.output<typeof prospectSchema> | z.output<typeof otherProspectSchema>;

/** What storing a round does with one of its accounts. */
export type RoundEntry =
  | { kind: 'new'; handle: string; prospect: ProspectInput }
  | { kind: 'existing'; handle: string }
  | { kind: 'invalid'; handle: string; reason: string };

export type RoundReview =
  | { ok: true; round: string | null; entries: RoundEntry[] }
  | { ok: false; error: 'not_json' | 'not_a_round' | 'too_many' };

/** The pipeline as stored, to review a round against. */
export interface KnownProspects {
  handles: ReadonlySet<string>;
  /** The normalized link of each prospect stored with one (absent where only X is reviewed) */
  urlKeys?: ReadonlySet<string>;
  /** Each partner link in use, by the handle that holds it */
  refs: ReadonlyMap<string, string>;
}

export interface RoundOutcome {
  added: string[];
  existing: string[];
  invalid: { handle: string; reason: string }[];
}

/** One prospect as the pipeline shows it. Dates are ISO strings. */
export interface ProspectRow {
  id: string;
  handle: string;
  name: string;
  kind: ProspectKind;
  channel: ProspectChannel;
  url: string | null;
  sourceUrl: string | null;
  language: string | null;
  /** ISO time of the last contact, null when none */
  lastContactAt: string | null;
  followers: number | null;
  followersVerified: boolean;
  band: ProspectBand;
  score: number;
  ref: string | null;
  review: boolean;
  why: string | null;
  notes: string | null;
  dm: string | null;
  followUp: string | null;
  status: ProspectStatus;
  statusAt: string;
  /** Who made the latest status change; null when none is recorded */
  statusBy: 'admin' | 'bot' | null;
  /** The admin's username, when an admin made it */
  statusAdmin: string | null;
  statusNote: string | null;
  /** Newsletter sign-ups that came through the prospect's link */
  signups: number;
}

export interface ApplicationRow {
  id: string;
  name: string;
  email: string;
  profileUrl: string;
  platform: string;
  audience: string;
  message: string | null;
  source: string;
  createdAt: string;
}

/** The sign-ups one campaign source brought, with the prospect whose link it is. */
export interface SignupSourceRow {
  source: string;
  signups: number;
  /** Null when the prospect's link has no sign-up yet */
  lastAt: string | null;
  prospectHandle: string | null;
  prospectName: string | null;
  prospectChannel: ProspectChannel | null;
}
