import { redirect } from 'next/navigation';

import { developmentToolsEnabled } from '@game/lib/developmentTools';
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
  const { change, team } = await searchParams;
  const wantsChange = change === 'true';
  const player = await requirePlayer(wantsChange ? gamePaths.franchiseChange : gamePaths.franchise);
  const isChanging = wantsChange && developmentToolsEnabled(player.admin);
  if (player.teamId !== null && !isChanging) {
    redirect(gamePaths.dashboard);
  }
  const [franchises, teamDetails] = await Promise.all([listFranchises(), readTeamDetails(team)]);
  return (
    <FranchiseScreen
      franchises={franchises}
      teamDetails={teamDetails}
      isChangingFranchise={isChanging}
    />
  );
}
