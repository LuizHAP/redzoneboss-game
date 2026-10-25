import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { queryRows } from './queryRows';

export async function countPartners(
  db: Database
): Promise<{ prospects: number; applications: number }> {
  const [row] = await queryRows<{ prospects: number; applications: number }>(
    db,
    sql`select (select count(*) from public.partner_prospects)::int as prospects,
      (select count(*) from public.partner_applications)::int as applications`
  );
  return { prospects: Number(row?.prospects ?? 0), applications: Number(row?.applications ?? 0) };
}
