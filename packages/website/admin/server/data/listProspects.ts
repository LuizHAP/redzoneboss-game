import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { iso, queryRows } from './queryRows';

import type {
  ProspectBand,
  ProspectKind,
  ProspectRow,
  ProspectStatus,
} from '@admin/lib/prospects/types';

interface ProspectQueryRow {
  id: string;
  handle: string;
  name: string;
  kind: ProspectKind;
  followers: number | null;
  followers_verified: boolean;
  band: ProspectBand;
  score: number;
  ref: string | null;
  review: boolean;
  why: string | null;
  notes: string | null;
  dm: string | null;
  follow_up: string | null;
  status: ProspectStatus;
  status_at: Date | string;
  signups: number;
}

// A partner's link lands in newsletter_signups.source (lib/campaign/signupOrigin).
const PROSPECTS = sql`
  select p.id, p.handle, p.name, p.kind, p.followers, p.followers_verified, p.band, p.score, p.ref,
    p.review, p.why, p.notes, p.dm, p.follow_up, p.status, p.status_at,
    (select count(*) from public.newsletter_signups s where s.source = p.ref)::int as signups
  from public.partner_prospects p
  order by p.score desc, p.created_at, p.handle
`;

/** Every prospect with its sign-ups, best score first. */
export async function listProspects(db: Database): Promise<ProspectRow[]> {
  const rows = await queryRows<ProspectQueryRow>(db, PROSPECTS);
  return rows.map((row) => ({
    id: row.id,
    handle: row.handle,
    name: row.name,
    kind: row.kind,
    followers: row.followers,
    followersVerified: row.followers_verified,
    band: row.band,
    score: Number(row.score),
    ref: row.ref,
    review: row.review,
    why: row.why,
    notes: row.notes,
    dm: row.dm,
    followUp: row.follow_up,
    status: row.status,
    statusAt: iso(row.status_at),
    signups: Number(row.signups),
  }));
}
