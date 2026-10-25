import { FlagsScreen } from '@admin/screens/flagsScreen/flagsScreen';
import { listFeatureFlags } from '@admin/server/data/listFeatureFlags';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { providerOfFlag } from '@game/lib/oauth/oauthProviders';
import { readConnectedProviders } from '@game/server/auth/readConnectedProviders';
import { getDatabase } from '@game/server/db/database';

export default async function FlagsPage() {
  await requireAdmin();
  // A fresh read, so a provider connected a moment ago in Supabase shows here at once.
  const [flags, connected] = await Promise.all([
    listFeatureFlags(getDatabase()),
    readConnectedProviders({ fresh: true }),
  ]);
  return (
    <FlagsScreen
      flags={flags.map((flag) => {
        const provider = providerOfFlag(flag.key);
        return provider === null ? flag : { ...flag, connected: connected.includes(provider) };
      })}
    />
  );
}
