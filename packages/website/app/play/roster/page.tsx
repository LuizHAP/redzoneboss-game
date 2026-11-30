import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { RosterScreen } from '@game/screens/rosterScreen/rosterScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getRoster } from '@game/server/data/roster/getRoster';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function RosterPage() {
  const player = await requireTeamPlayer(gamePaths.roster);
  const [hub, { roster, rosterCounts, injuries }] = await Promise.all([
    getHub(player),
    getRoster(player),
  ]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <RosterScreen
        roster={roster}
        rosterCounts={rosterCounts}
        hubRoster={hub?.roster ?? null}
        injuries={injuries}
      />
    </>
  );
}
