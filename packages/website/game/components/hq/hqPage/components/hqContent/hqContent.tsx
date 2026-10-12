import type { HqContentProps } from './types';

import { AroundTheLeague } from '@game/components/hq/aroundTheLeague/aroundTheLeague';
import { DivisionTable } from '@game/components/hq/divisionTable/divisionTable';
import { RecentResults } from '@game/components/hq/recentResults/recentResults';
import { RosterPulse } from '@game/components/hq/rosterPulse/rosterPulse';
import { TeamCalendar } from '@game/components/hq/teamCalendar/teamCalendar';
import { TeamCard } from '@game/components/hq/teamCard/teamCard';
import { WeekGameCard } from '@game/components/hq/weekGameCard/weekGameCard';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

export const HQ_COLUMN = 'contents lg:flex lg:flex-col lg:gap-4';

/** Three columns from lg up; below lg the columns dissolve into one flex column ordered for a phone. */
export function HqContent({ snapshot, cardActions }: HqContentProps) {
  const { team, season, record, weekCard } = snapshot;
  const { conferenceNames } = useLeagueIdentity();

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_2.4fr_1.15fr] lg:items-start">
      <div className={HQ_COLUMN}>
        <div className="order-3">
          <TeamCard team={team} record={record} />
        </div>
        <div className="order-7">
          <RosterPulse roster={snapshot.roster} />
        </div>
      </div>
      <div className={HQ_COLUMN}>
        <div className="order-1">
          <WeekGameCard
            weekCard={weekCard}
            team={team}
            season={season}
            record={record}
            {...cardActions}
          />
        </div>
        <div className="order-4">
          <AroundTheLeague games={snapshot.weekGames} week={season.currentWeek} teamId={team.id} />
        </div>
        <div className="order-5">
          <RecentResults games={snapshot.results} teamId={team.id} />
        </div>
      </div>
      <div className={HQ_COLUMN}>
        <div className="order-2">
          <DivisionTable
            divisionName={`${conferenceNames[team.conference]} ${team.division}`}
            rows={snapshot.division}
            teamId={team.id}
          />
        </div>
        <div className="order-6">
          <TeamCalendar upcoming={snapshot.upcoming} results={snapshot.results} teamId={team.id} />
        </div>
      </div>
    </div>
  );
}
