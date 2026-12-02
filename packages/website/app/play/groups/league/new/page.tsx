import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { CreateLeagueScreen } from '@game/screens/createLeagueScreen/createLeagueScreen';
import { getGroupsHub } from '@game/server/data/groups/getGroupsHub';
import { getLeagueCreatePage } from '@game/server/data/leagues/getLeagueCreatePage';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function NewLeaguePage() {
  const player = await requireSessionPlayer(gamePaths.leagueNew);
  const page = await getLeagueCreatePage(player);
  return (
    <>
      <CareerHub snapshot={await getGroupsHub(player)} />
      <CreateLeagueScreen {...page} />
    </>
  );
}
