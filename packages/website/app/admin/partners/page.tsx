import { PartnersFrame } from '@admin/components/partnersFrame/partnersFrame';
import { PartnersScreen } from '@admin/screens/partnersScreen/partnersScreen';
import { countPartners } from '@admin/server/data/countPartners';
import { listProspects } from '@admin/server/data/listProspects';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function PartnersPage() {
  await requireAdmin();
  const db = getDatabase();
  const [counts, rows] = await Promise.all([countPartners(db), listProspects(db)]);
  return (
    <PartnersFrame counts={counts}>
      <PartnersScreen rows={rows} />
    </PartnersFrame>
  );
}
