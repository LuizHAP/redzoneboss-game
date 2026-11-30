import { gamePaths } from '@game/navigation/gamePaths';
import { NewIdeaScreen } from '@game/screens/newIdeaScreen/newIdeaScreen';
import { getNewIdeaPage } from '@game/server/data/ideas/getNewIdeaPage';
import { requireSessionPlayer } from '@game/server/session/requirePlayer';

export default async function NewIdeaPage() {
  const player = await requireSessionPlayer(gamePaths.ideasNew);
  const { quota, username, usernameChosen } = await getNewIdeaPage(player);
  return <NewIdeaScreen quota={quota} username={username} usernameChosen={usernameChosen} />;
}
