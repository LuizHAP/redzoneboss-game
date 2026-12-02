import type { LeagueLobbyProps } from './types';
import { InviteCard } from '../../groups/inviteCard/inviteCard';
import { LeagueMemberList } from '../leagueMemberList/leagueMemberList';
import { StartLeagueAction } from '../startLeagueAction/startLeagueAction';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function LeagueLobby({ league }: LeagueLobbyProps) {
  return (
    <div className="grid items-start gap-4 md:grid-cols-[1fr_320px]">
      <section className="flex min-w-0 flex-col gap-3" aria-label={LEAGUE_TEXTS.lobbyHeading}>
        <h2 className="font-display text-xl font-semibold">{LEAGUE_TEXTS.lobbyHeading}</h2>
        <LeagueMemberList seats={league.seats} clubs={league.clubs} showReady={false} />
        {league.owner ? (
          <StartLeagueAction
            groupId={league.groupId}
            humans={league.seats.filter((seat) => seat.teamId !== null).length}
          />
        ) : (
          <p className="text-[13px] text-muted-foreground">{LEAGUE_TEXTS.waitingOwner}</p>
        )}
      </section>
      <aside className="flex min-w-0 flex-col gap-3">
        <InviteCard groupId={league.groupId} code={league.code} owner={false} />
      </aside>
    </div>
  );
}
