import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { GroupNotFoundScreen } from '@game/screens/groupNotFoundScreen/groupNotFoundScreen';
import { GroupScreen } from '@game/screens/groupScreen/groupScreen';
import { LeagueScreen } from '@game/screens/leagueScreen/leagueScreen';
import { getGroupPage } from '@game/server/data/groups/getGroupPage';
import { getGroupsHub } from '@game/server/data/groups/getGroupsHub';
import { readGroupBoardQuery } from '@game/server/data/groups/readGroupBoardQuery';
import { getLeaguePage } from '@game/server/data/leagues/getLeaguePage';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

interface GroupPageProps {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function GroupPage({ params, searchParams }: GroupPageProps) {
  const { groupId } = await params;
  const player = await requireSessionPlayer(gamePaths.group(groupId));
  const { board } = readGroupBoardQuery(await searchParams);
  const [hub, league] = await Promise.all([getGroupsHub(player), getLeaguePage(player, groupId)]);
  if (league !== null) {
    return (
      <>
        <CareerHub snapshot={hub} />
        <LeagueScreen league={league} />
      </>
    );
  }
  const page = await getGroupPage(player, groupId);
  return (
    <>
      <CareerHub snapshot={hub} />
      {page === null ? (
        <GroupNotFoundScreen />
      ) : (
        <GroupScreen page={page} board={board} now={new Date().toISOString()} />
      )}
    </>
  );
}
