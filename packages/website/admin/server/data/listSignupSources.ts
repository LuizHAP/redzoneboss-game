import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { iso, queryRows } from './queryRows';

import type { SignupSourceRow } from '@admin/lib/prospects/types';

interface SourceQueryRow {
  source: string;
  signups: number;
  last_at: Date | string;
  prospect_handle: string | null;
}

// "website" is the sign-up with no partner link and no campaign.
const SOURCES = sql`
  select s.source, count(*)::int as signups, max(s.created_at) as last_at,
    p.handle as prospect_handle
  from public.newsletter_signups s
  left join public.partner_prospects p on p.ref = s.source
  where s.source is not null and s.source <> 'website'
  group by s.source, p.handle
  order by signups desc, s.source
`;

/** Each partner link or campaign that brought newsletter sign-ups, most first. */
export async function listSignupSources(db: Database): Promise<SignupSourceRow[]> {
  const rows = await queryRows<SourceQueryRow>(db, SOURCES);
  return rows.map((row) => ({
    source: row.source,
    signups: Number(row.signups),
    lastAt: iso(row.last_at),
    prospectHandle: row.prospect_handle,
  }));
}
