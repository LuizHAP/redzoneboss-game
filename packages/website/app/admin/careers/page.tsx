import { listCareers } from '@endzone/league/services/fastForward/listCareers/listCareers';

import { CareersScreen } from '@admin/screens/careersScreen/careersScreen';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function CareersPage() {
  await requireAdmin();
  return <CareersScreen careers={await listCareers(getDatabase(), new Date())} />;
}
