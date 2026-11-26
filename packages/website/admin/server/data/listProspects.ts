import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { iso, queryRows } from './queryRows';

import type {
  ProspectBand,
  ProspectChannel,
  ProspectKind,
  ProspectRow,
  ProspectStatus,
} from '@admin/lib/prospects/types';

interface ProspectQueryRow {
  id: string;
  handle: string;
  name: string;
  kind: ProspectKind;
  channel: ProspectChannel;
  url: string | null;
  source_url: string | null;
  language: string | null;
  last_contact_at: Date | string | null;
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
  status_by: 'admin' | 'bot' | null;
  status_admin: string | null;
  status_note: string | null;
  signups: number;
}

// A partner's link lands in newsletter_signups.source (lib/campaign/signupOrigin).
const PROSPECTS = sql`
  select p.id, p.handle, p.name, p.kind, p.channel, p.url, p.source_url, p.language,
    p.last_contact_at, p.followers, p.followers_verified, p.band, p.score, p.ref,
    p.review, p.why, p.notes, p.dm, p.follow_up, p.status, p.status_at,
    latest.source as status_by, latest.username as status_admin, latest.note as status_note,
    (select count(*) from public.newsletter_signups s where s.source = p.ref)::int as signups
  from public.partner_prospects p
  left join lateral (
    select c.source, c.note, case when c.source = 'admin' then u.username end as username
    from public.partner_prospect_status_changes c
    left join public.users u on u.id = c.changed_by
    where c.prospect_id = p.id
    order by c.created_at desc, c.id desc
    limit 1
  ) latest on true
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
    channel: row.channel,
    url: row.url,
    sourceUrl: row.source_url,
    language: row.language,
    lastContactAt: row.last_contact_at === null ? null : iso(row.last_contact_at),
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
    statusBy: row.status_by,
    statusAdmin: row.status_admin,
    statusNote: row.status_note,
    signups: Number(row.signups),
  }));
}
