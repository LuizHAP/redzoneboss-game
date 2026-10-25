import { PartnersFrame } from '@admin/components/partnersFrame/partnersFrame';
import { ApplicationsScreen } from '@admin/screens/applicationsScreen/applicationsScreen';
import { countPartners } from '@admin/server/data/countPartners';
import { listApplications } from '@admin/server/data/listApplications';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function PartnerApplicationsPage() {
  await requireAdmin();
  const db = getDatabase();
  const [counts, rows] = await Promise.all([countPartners(db), listApplications(db)]);
  return (
    <PartnersFrame counts={counts}>
      <ApplicationsScreen rows={rows} />
    </PartnersFrame>
  );
}
