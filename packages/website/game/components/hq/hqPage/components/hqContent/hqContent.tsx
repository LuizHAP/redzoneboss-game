import { useRouter } from 'next/navigation';

import type { HqContentProps } from './types';

import { AroundTheLeague } from '@game/components/hq/aroundTheLeague/aroundTheLeague';
import { DivisionTable } from '@game/components/hq/divisionTable/divisionTable';
import { DraftBlock } from '@game/components/hq/draftBlock/draftBlock';
import { JobBlock } from '@game/components/hq/jobBlock/jobBlock';
import { MarketBlock } from '@game/components/hq/marketBlock/marketBlock';
import { NewsBlock } from '@game/components/hq/newsBlock/newsBlock';
import { OffseasonSummary } from '@game/components/hq/offseasonSummary/offseasonSummary';
import { PlayoffPicture } from '@game/components/hq/playoffPicture/playoffPicture';
import { PressBlock } from '@game/components/hq/pressBlock/pressBlock';
import { RecentResults } from '@game/components/hq/recentResults/recentResults';
import { RenewalsBlock } from '@game/components/hq/renewalsBlock/renewalsBlock';
import { RosterPulse } from '@game/components/hq/rosterPulse/rosterPulse';
import { SeasonBracket } from '@game/components/hq/seasonBracket/seasonBracket';
import { SeasonHonors } from '@game/components/hq/seasonHonors/seasonHonors';
import { TeamCalendar } from '@game/components/hq/teamCalendar/teamCalendar';
import { TeamCard } from '@game/components/hq/teamCard/teamCard';
import { TradeProposalsBlock } from '@game/components/hq/tradeProposalsBlock/tradeProposalsBlock';
import { WeekGameCard } from '@game/components/hq/weekGameCard/weekGameCard';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { gamePaths } from '@game/navigation/gamePaths';

export const HQ_COLUMN = 'contents lg:flex lg:flex-col lg:gap-4';

/** Three columns from lg up; below lg the columns dissolve into one flex column ordered for a phone. */
export function HqContent({ snapshot, bracket = null, cardActions }: HqContentProps) {
  const { team, season, record, weekCard } = snapshot;
  const { conferenceNames } = useLeagueIdentity();
  const router = useRouter();
  const draftOpen = snapshot.draft != null && snapshot.draft.state !== 'complete';

  return (
    <div className="space-y-4">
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
              lastResult={snapshot.results[0] ?? null}
              seasonResult={snapshot.seasonResult}
              {...cardActions}
              draftOpen={draftOpen}
              renewalsLeaving={snapshot.renewals?.leavingPlayers ?? []}
              onOpenGame={draftOpen ? () => router.push(gamePaths.draft) : cardActions.onOpenGame}
            />
          </div>
          {snapshot.offseason && (
            <div className="order-4">
              <OffseasonSummary summary={snapshot.offseason} />
            </div>
          )}
          <div className="order-4">
            <AroundTheLeague
              games={snapshot.weekGames}
              week={season.currentWeek}
              teamId={team.id}
            />
          </div>
          <div className="order-4">
            <NewsBlock news={snapshot.news} />
          </div>
          <div className="order-4">
            <JobBlock job={snapshot.job} />
          </div>
          {snapshot.tradeProposals && (
            <div className="order-3">
              <TradeProposalsBlock trades={snapshot.tradeProposals} />
            </div>
          )}
          {snapshot.renewals && (
            <div className="order-3">
              <RenewalsBlock renewals={snapshot.renewals} year={season.year + 1} />
            </div>
          )}
          {snapshot.draft && (
            <div className="order-3">
              <DraftBlock draft={snapshot.draft} year={season.year} />
            </div>
          )}
          <div className="order-4">
            <MarketBlock market={snapshot.market} roster={snapshot.roster} />
          </div>
          {snapshot.press && (
            <div className="order-4">
              <PressBlock press={snapshot.press} />
            </div>
          )}
          <div className="order-5">
            <RecentResults games={snapshot.results} teamId={team.id} />
          </div>
        </div>
        <div className={HQ_COLUMN}>
          {snapshot.seasonResult && (
            <div className="order-2">
              <SeasonHonors result={snapshot.seasonResult} teamId={team.id} />
            </div>
          )}
          {snapshot.playoffs && (
            <div className="order-2">
              <PlayoffPicture
                playoffs={snapshot.playoffs}
                teamId={team.id}
                conference={team.conference}
              />
            </div>
          )}
          <div className="order-2">
            <DivisionTable
              divisionName={`${conferenceNames[team.conference]} ${team.division}`}
              rows={snapshot.division}
              teamId={team.id}
            />
          </div>
          <div className="order-6">
            <TeamCalendar
              upcoming={snapshot.upcoming}
              results={snapshot.results}
              teamId={team.id}
            />
          </div>
        </div>
      </div>
      {bracket && <SeasonBracket bracket={bracket} teamId={team.id} />}
    </div>
  );
}
