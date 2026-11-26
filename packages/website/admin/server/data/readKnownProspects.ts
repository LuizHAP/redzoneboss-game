import 'server-only';

import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import type { Database } from '@endzone/database/types';

import type { KnownProspects } from '@admin/lib/prospects/types';

export async function readKnownProspects(db: Database): Promise<KnownProspects> {
  const rows = await db
    .select({
      handle: partnerProspects.handle,
      ref: partnerProspects.ref,
      urlKey: partnerProspects.urlKey,
    })
    .from(partnerProspects);
  return {
    handles: new Set(rows.map(({ handle }) => handle)),
    urlKeys: new Set(rows.flatMap(({ urlKey }) => (urlKey === null ? [] : [urlKey]))),
    refs: new Map(rows.flatMap(({ handle, ref }) => (ref === null ? [] : [[ref, handle]]))),
  };
}
