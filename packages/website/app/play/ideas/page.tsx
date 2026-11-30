import { gamePaths } from '@game/navigation/gamePaths';
import { IdeasScreen } from '@game/screens/ideasScreen/ideasScreen';
import { getIdeasBoard } from '@game/server/data/ideas/getIdeasBoard';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function IdeasPage() {
  const player = await requireSessionPlayer(gamePaths.ideas);
  const { ideas, votedCount } = await getIdeasBoard(player);
  return <IdeasScreen ideas={ideas} votedCount={votedCount} />;
}
