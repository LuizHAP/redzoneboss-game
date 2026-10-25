import 'server-only';

import { partnerApplications } from '@endzone/database/schema/partnerApplications';
import type { Database } from '@endzone/database/types';
import { desc } from 'drizzle-orm';

import type { ApplicationRow } from '@admin/lib/prospects/types';

/** The /partners applications, newest first. */
export async function listApplications(db: Database): Promise<ApplicationRow[]> {
  const rows = await db
    .select({
      id: partnerApplications.id,
      name: partnerApplications.name,
      email: partnerApplications.email,
      profileUrl: partnerApplications.profileUrl,
      platform: partnerApplications.platform,
      audience: partnerApplications.audience,
      message: partnerApplications.message,
      source: partnerApplications.source,
      createdAt: partnerApplications.createdAt,
    })
    .from(partnerApplications)
    .orderBy(desc(partnerApplications.createdAt));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}
