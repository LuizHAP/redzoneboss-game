import { gamePaths } from '@game/navigation/gamePaths';
import { MyIdeasScreen } from '@game/screens/myIdeasScreen/myIdeasScreen';
import { getMyIdeas } from '@game/server/data/ideas/getMyIdeas';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function MyIdeasPage() {
  const player = await requireSessionPlayer(gamePaths.ideasMine);
  const { ideas, quota, username } = await getMyIdeas(player);
  return <MyIdeasScreen ideas={ideas} quota={quota} username={username} />;
}
