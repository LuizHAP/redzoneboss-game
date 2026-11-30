import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { getInviteLanding } from '@game/server/data/groups/getInviteLanding';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

import { GroupInvitePage } from '@/components/groupInvitePage/groupInvitePage';

export const metadata: Metadata = {
  title: 'Convite para um grupo · Redzone Boss',
  description: 'Entre no grupo de amigos do Redzone Boss com o código do convite.',
  robots: { index: false, follow: false },
};

export default async function GroupInviteRoute({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const view = await getInviteLanding(await verifyPlayer(), code);
  if (view.kind === 'closed') redirect(gamePaths.maintenance);
  return <GroupInvitePage view={view} />;
}
