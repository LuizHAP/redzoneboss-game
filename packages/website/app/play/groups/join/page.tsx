import { normalizeGroupCode } from '@endzone/shared/utils/groupCode';
import { redirect } from 'next/navigation';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { JoinGroupScreen } from '@game/screens/joinGroupScreen/joinGroupScreen';
import { getGroupsHub } from '@game/server/data/groups/getGroupsHub';
import { getJoinPage } from '@game/server/data/groups/getJoinPage';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<{ code?: string | string[] }>;

export default async function JoinGroupPage({ searchParams }: { searchParams: SearchParams }) {
  const asked = (await searchParams).code;
  const raw = (Array.isArray(asked) ? asked[0] : asked) ?? '';
  const address = gamePaths.groupsJoin(normalizeGroupCode(raw) ?? undefined);
  const player = await requireSessionPlayer(address);
  if (!player.usernameChosen) {
    redirect(loginWithReturnUrl(address, gamePaths.username));
  }
  const [hub, join] = await Promise.all([getGroupsHub(player), getJoinPage(player, raw)]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <JoinGroupScreen
        initialCode={join.code}
        lockedMinutes={join.lockedMinutes}
        fromLink={join.code !== ''}
      />
    </>
  );
}
