import { FlagsScreen } from '@admin/screens/flagsScreen/flagsScreen';
import { listFeatureFlags } from '@admin/server/data/listFeatureFlags';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function FlagsPage() {
  await requireAdmin();
  return <FlagsScreen flags={await listFeatureFlags(getDatabase())} />;
}
