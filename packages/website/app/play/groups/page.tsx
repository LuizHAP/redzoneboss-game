import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { GroupsScreen } from '@game/screens/groupsScreen/groupsScreen';
import { getGroupsHub } from '@game/server/data/groups/getGroupsHub';
import { getGroupsPage } from '@game/server/data/groups/getGroupsPage';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function GroupsPage() {
  const player = await requireSessionPlayer(gamePaths.groups);
  const [hub, groups] = await Promise.all([getGroupsHub(player), getGroupsPage(player)]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <GroupsScreen groups={groups} />
    </>
  );
}
