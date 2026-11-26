import { createGameSchema } from '@endzone/shared/schemas';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { defaultScheduleWeek } from '@game/lib/schedule/defaultScheduleWeek';
import { gamePaths } from '@game/navigation/gamePaths';
import { ScheduleScreen } from '@game/screens/scheduleScreen/scheduleScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getWeek } from '@game/server/data/schedule/getWeek';
import { getCurrentSeason } from '@game/server/data/season/getCurrentSeason';
import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { getPlayoffSeeding } from '@game/server/data/season/getPlayoffSeeding';
import type { CurrentSeason } from '@game/server/data/season/types';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function readSchedule(season: CurrentSeason | null, requestedWeek: unknown) {
  if (season === null) {
    return { week: 1, games: [], seeding: null, bracket: null };
  }
  const parsedWeek = createGameSchema.shape.week.safeParse(Number(requestedWeek));
  const week = parsedWeek.success ? parsedWeek.data : defaultScheduleWeek(season);
  const [games, seeding, bracket] = await Promise.all([
    getWeek(season.id, week),
    getPlayoffSeeding(season.id),
    getPlayoffBracket(season.id),
  ]);
  return { week, games, seeding, bracket };
}

export default async function SchedulePage({ searchParams }: { searchParams: SearchParams }) {
  const player = await requireTeamPlayer(gamePaths.schedule);
  const [hub, season, { week: requestedWeek }] = await Promise.all([
    getHub(player),
    getCurrentSeason(player.career.seasonId),
    searchParams,
  ]);
  const schedule = await readSchedule(season, requestedWeek);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <ScheduleScreen
          season={season}
          {...schedule}
          calendar={hub === null ? null : { upcoming: hub.upcoming, results: hub.results }}
        />
      </Suspense>
    </>
  );
}
