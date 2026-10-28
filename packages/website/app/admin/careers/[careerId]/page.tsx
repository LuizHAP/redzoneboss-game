import { teams } from '@endzone/database/schema/teams';
import { readAdminCareer } from '@endzone/league/services/fastForward/listCareers/listCareers';
import { notFound } from 'next/navigation';

import { CareerFastForwardScreen } from '@admin/screens/careerFastForwardScreen/careerFastForwardScreen';
import { requireAdmin } from '@admin/server/session/requireAdmin';
import { getDatabase } from '@game/server/db/database';

export default async function CareerFastForwardPage({
  params,
}: {
  params: Promise<{ careerId: string }>;
}) {
  const admin = await requireAdmin();
  const { careerId } = await params;
  const db = getDatabase();
  const [career, allTeams] = await Promise.all([
    readAdminCareer(db, decodeURIComponent(careerId), new Date()),
    db.select({ id: teams.id, city: teams.city, name: teams.name }).from(teams),
  ]);
  if (career === null) {
    notFound();
  }
  return (
    <CareerFastForwardScreen
      career={career}
      runningHere={career.held && career.mark?.adminUserId === admin.userId}
      teamNames={Object.fromEntries(allTeams.map((team) => [team.id, `${team.city} ${team.name}`]))}
    />
  );
}
