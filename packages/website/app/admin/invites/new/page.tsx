import { InviteScreen } from '@admin/screens/inviteScreen/inviteScreen';
import { readKnownInvites } from '@admin/server/data/readKnownInvites';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function NewInvitePage() {
  await requireAdmin();
  const known = await readKnownInvites(getDatabase());
  return <InviteScreen known={[...known]} />;
}
