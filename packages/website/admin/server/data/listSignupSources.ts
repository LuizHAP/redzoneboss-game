import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { iso, queryRows } from './queryRows';

import type { ProspectChannel, SignupSourceRow } from '@admin/lib/prospects/types';

interface SourceQueryRow {
  source: string;
  signups: number;
  last_at: Date | string | null;
  prospect_handle: string | null;
  prospect_name: string | null;
  prospect_channel: ProspectChannel | null;
}

// "website" is the sign-up with no partner link and no campaign. An erased prospect has no ref and
// is "do_not_contact", so it drops out while its old sign-ups stay under their source.
const SOURCES = sql`
  with sources as (
    select source, count(*)::int as signups, max(created_at) as last_at
    from public.newsletter_signups
    where source is not null and source <> 'website'
    group by source
  ), linked as (
    select ref, handle, name, channel
    from public.partner_prospects
    where ref is not null and status <> 'do_not_contact'
  )
  select coalesce(s.source, l.ref) as source, coalesce(s.signups, 0) as signups, s.last_at,
    l.handle as prospect_handle, l.name as prospect_name, l.channel as prospect_channel
  from sources s
  full join linked l on l.ref = s.source
  order by signups desc, source
`;

/** Each campaign source that brought newsletter sign-ups and each prospect link, most first. */
export async function listSignupSources(db: Database): Promise<SignupSourceRow[]> {
  const rows = await queryRows<SourceQueryRow>(db, SOURCES);
  return rows.map((row) => ({
    source: row.source,
    signups: Number(row.signups),
    lastAt: row.last_at === null ? null : iso(row.last_at),
    prospectHandle: row.prospect_handle,
    prospectName: row.prospect_name,
    prospectChannel: row.prospect_channel,
  }));
}
