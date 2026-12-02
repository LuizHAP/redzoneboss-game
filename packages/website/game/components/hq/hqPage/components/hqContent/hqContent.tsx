import { useRouter } from 'next/navigation';

import type { HqContentProps } from './types';

import { AgendaCard } from '@game/components/hq/agendaCard/agendaCard';
import { DivisionTable } from '@game/components/hq/divisionTable/divisionTable';
import { HqJobOffer } from '@game/components/hq/hqJobOffer/hqJobOffer';
import { OffseasonSummary } from '@game/components/hq/offseasonSummary/offseasonSummary';
import { PlayoffPicture } from '@game/components/hq/playoffPicture/playoffPicture';
import { SeasonBracket } from '@game/components/hq/seasonBracket/seasonBracket';
import { SeasonHonors } from '@game/components/hq/seasonHonors/seasonHonors';
import { TeamCard } from '@game/components/hq/teamCard/teamCard';
import { WeekGameCard } from '@game/components/hq/weekGameCard/weekGameCard';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { gamePaths } from '@game/navigation/gamePaths';

export const HQ_COLUMN = 'contents lg:flex lg:flex-col lg:gap-4';

/** Two columns from lg up; below lg the columns dissolve into one flex column ordered for a phone. */
export function HqContent({
  snapshot,
  agenda,
  employedOffer = null,
  readId,
  bracket = null,
  seasonCard,
  league = null,
  cardActions,
}: HqContentProps) {
  const { team, season, record, weekCard } = snapshot;
  const { conferenceNames } = useLeagueIdentity();
  const router = useRouter();
  const draftOpen = snapshot.draft != null && snapshot.draft.state !== 'complete';

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className={HQ_COLUMN}>
          <div data-testid="hq-block" className="order-1">
            <AgendaCard agenda={agenda} week={season.currentWeek} readId={readId} />
          </div>
          {employedOffer !== null && (
            <div data-testid="hq-block" className="order-2">
              <HqJobOffer offer={employedOffer} />
            </div>
          )}
          <div data-testid="hq-block" className="order-3">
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
              seasonCard={seasonCard}
              league={league}
              onOpenGame={draftOpen ? () => router.push(gamePaths.draft) : cardActions.onOpenGame}
            />
          </div>
        </div>
        <div className={HQ_COLUMN}>
          <div data-testid="hq-block" className="order-4">
            <TeamCard team={team} record={record} roster={snapshot.roster} />
          </div>
          <div data-testid="hq-block" className="order-5">
            <DivisionTable
              divisionName={`${conferenceNames[team.conference]} ${team.division}`}
              rows={snapshot.division}
              teamId={team.id}
            />
          </div>
        </div>
      </div>
      {(snapshot.offseason || snapshot.seasonResult || snapshot.playoffs) && (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {snapshot.offseason && (
            <div data-testid="hq-block">
              <OffseasonSummary summary={snapshot.offseason} />
            </div>
          )}
          {snapshot.seasonResult && (
            <div data-testid="hq-block">
              <SeasonHonors result={snapshot.seasonResult} teamId={team.id} />
            </div>
          )}
          {snapshot.playoffs && (
            <div data-testid="hq-block">
              <PlayoffPicture
                playoffs={snapshot.playoffs}
                teamId={team.id}
                conference={team.conference}
              />
            </div>
          )}
        </div>
      )}
      {bracket && (
        <div data-testid="hq-block">
          <SeasonBracket bracket={bracket} teamId={team.id} />
        </div>
      )}
    </div>
  );
}
