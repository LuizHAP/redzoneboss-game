import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { FranchiseScreen } from '@game/screens/franchiseScreen/franchiseScreen';
import { getFranchise } from '@game/server/data/league/getFranchise';
import { getFranchiseRoster } from '@game/server/data/league/getFranchiseRoster';
import { listFranchises } from '@game/server/data/league/listFranchises';
import { requirePlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function readTeamDetails(teamId: string | string[] | undefined) {
  if (typeof teamId !== 'string') {
    return null;
  }
  const [franchise, roster] = await Promise.all([getFranchise(teamId), getFranchiseRoster(teamId)]);
  return franchise === null ? null : { ...franchise, roster };
}

export default async function FranchisePage({ searchParams }: { searchParams: SearchParams }) {
  const { team, restarted } = await searchParams;
  const player = await requirePlayer(gamePaths.franchise);
  if (player.teamId !== null) {
    redirect(gamePaths.dashboard);
  }
  const [franchises, teamDetails] = await Promise.all([listFranchises(), readTeamDetails(team)]);
  return (
    <FranchiseScreen
      franchises={franchises}
      teamDetails={teamDetails}
      careerDeleted={restarted === 'true' && player.admin}
    />
  );
}
