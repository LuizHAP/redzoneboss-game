import type { LeagueWeekCardProps } from './types';
import { ClosedWeekNote } from '../closedWeekNote/closedWeekNote';
import { DeadlineCountdown } from '../deadlineCountdown/deadlineCountdown';
import { LeagueMemberList } from '../leagueMemberList/leagueMemberList';
import { LeagueViewTracker } from '../leagueViewTracker/leagueViewTracker';
import { ReadyButton } from '../readyButton/readyButton';

import { championText, LEAGUE_TEXTS, weekLabel } from '@/lib/leagues/leagueMessages';

const GAME_TEXT = {
  unplayed: 'Seu jogo ainda não foi jogado.',
  inProgress: 'Seu jogo está em andamento.',
  final: 'Seu jogo terminou.',
  bye: 'Semana de folga.',
} as const;

export function LeagueWeekCard({ week }: LeagueWeekCardProps) {
  const clubs = Object.entries(week.clubNames).map(([teamId, name]) => ({
    teamId,
    name,
    heldBy: null,
  }));
  const ownSeat = week.seats.find((seat) => seat.you);
  const outOfPlayoffs = ownSeat?.outOfPlayoffs === true;
  const champion = week.champion === null ? null : week.clubNames[week.champion.teamId];

  return (
    <section
      aria-label={weekLabel(week.week)}
      data-testid="league-week-card"
      className="flex flex-col gap-3 rounded-lg border p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold">{weekLabel(week.week)}</h3>
        {week.champion === null && (
          <DeadlineCountdown deadlineAt={week.deadlineAt} closing={week.closing} />
        )}
      </div>
      {champion !== undefined && champion !== null ? (
        <>
          <p className="font-display text-xl font-semibold">{championText(champion)}</p>
          <p className="text-[13px] text-muted-foreground">{LEAGUE_TEXTS.seasonNextMissing}</p>
        </>
      ) : (
        <>
          <p className="text-[13px] text-muted-foreground">{GAME_TEXT[week.own.gameState]}</p>
          {outOfPlayoffs ? (
            <p className="text-[13px] font-semibold">{LEAGUE_TEXTS.outOfPlayoffs}</p>
          ) : (
            <ReadyButton
              groupId={week.groupId}
              week={week.week}
              ready={week.own.ready}
              gameState={week.own.gameState}
              againstHuman={week.own.againstHuman}
            />
          )}
        </>
      )}
      <div className="flex flex-col gap-1.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {LEAGUE_TEXTS.humans}
        </h4>
        <LeagueMemberList seats={week.seats} clubs={clubs} showReady />
      </div>
      <ClosedWeekNote close={week.lastClose} seats={week.seats} />
      <LeagueViewTracker />
    </section>
  );
}
