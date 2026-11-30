import { redirect } from 'next/navigation';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { CreateGroupScreen } from '@game/screens/createGroupScreen/createGroupScreen';
import { getGroupsHub } from '@game/server/data/groups/getGroupsHub';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function NewGroupPage() {
  const player = await requireSessionPlayer(gamePaths.groupsNew);
  if (!player.usernameChosen) {
    redirect(loginWithReturnUrl(gamePaths.groupsNew, gamePaths.username));
  }
  return (
    <>
      <CareerHub snapshot={await getGroupsHub(player)} />
      <CreateGroupScreen username={player.username} />
    </>
  );
}
