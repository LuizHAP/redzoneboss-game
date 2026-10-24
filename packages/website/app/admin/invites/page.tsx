import { inviteTotals } from '@admin/lib/inviteTotals';
import { InvitesScreen } from '@admin/screens/invitesScreen/invitesScreen';
import { listInvites } from '@admin/server/data/listInvites';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

import { isGameOpen } from '@/lib/gameAvailability';

export default async function InvitesPage() {
  await requireAdmin();
  const [rows, gameOpen] = await Promise.all([listInvites(getDatabase()), isGameOpen()]);
  return <InvitesScreen rows={rows} totals={inviteTotals(rows, new Date())} gameOpen={gameOpen} />;
}
