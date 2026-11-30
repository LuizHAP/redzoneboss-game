import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { queryRows } from '@admin/server/data/queryRows';

import { SHORT_LINKS } from '@/lib/campaign/shortLinks';

// A ref equal to a source the sign-ups already carry would take over that source's count.
const TAKEN = sql`
  select ref as value from public.partner_prospects where ref is not null
  union
  select source as value from public.newsletter_signups where source is not null
`;

export async function readTakenRefs(db: Database): Promise<ReadonlySet<string>> {
  const rows = await queryRows<{ value: string }>(db, TAKEN);
  return new Set([...rows.map((row) => row.value), 'website', ...Object.values(SHORT_LINKS)]);
}
