import 'server-only';

import { featureFlags } from '@endzone/database/schema/featureFlags';
import type { Database } from '@endzone/database/types';
import { asc, sql } from 'drizzle-orm';

import type { FeatureFlagRow } from '@admin/lib/types';

export async function listFeatureFlags(db: Database): Promise<FeatureFlagRow[]> {
  // updated_at is stored as text, so it is read back through timestamptz to be an ISO date.
  const rows = await db
    .select({
      key: featureFlags.key,
      enabled: featureFlags.enabled,
      updatedAt: sql<string>`to_char(${featureFlags.updatedAt}::timestamptz at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
    })
    .from(featureFlags)
    .orderBy(asc(featureFlags.key));
  return rows;
}
