import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { Trophy } from 'lucide-react';

import { SeasonShareSection } from './components/seasonShareSection/seasonShareSection';
import { StartSeasonAction } from './components/startSeasonAction/startSeasonAction';
import type { SeasonCompleteViewProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { playoffFinishLabel } from '@game/lib/career/playoffFinishLabel';
import { recordLabel } from '@game/lib/career/recordLabel';
import { gameResult } from '@game/lib/career/resultLabel';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { teamFullName } from '@game/lib/teamNames/teamNames';
import { cn } from '@game/lib/utils';

export function SeasonCompleteView({
  result,
  team,
  record,
  leaving = [],
  seasonCard,
}: SeasonCompleteViewProps) {
  const conference = useLeagueIdentity().conferenceNames[team.conference];
  const { superBowl, champion } = result;
  const [winner, loser] =
    superBowl.home.score > superBowl.away.score
      ? [superBowl.home, superBowl.away]
      : [superBowl.away, superBowl.home];
  const won = result.teamFinish === 'champion';
  const seed = result.teamSeed === null ? '' : `, ${conference} #${result.teamSeed} seed`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <Trophy className="h-9 w-9 text-amber-500" aria-hidden="true" />
        <p className="font-display text-sm font-semibold uppercase tracking-[0.24em] text-amber-600 dark:text-amber-400">
          {result.year} champions
        </p>
        <TeamMark team={champion} size="lg" />
        <p className="font-display text-3xl font-bold uppercase leading-none sm:text-4xl">
          {teamFullName(champion)}
        </p>
        <p className="font-display text-xl font-bold tabular-nums">
          {`${winner.team.abbreviation} ${winner.score} – ${loser.score} ${loser.team.abbreviation}`}
        </p>
      </div>

      <div className="space-y-2 border-t pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {`${won ? 'Your run' : 'Your season'} · ${recordLabel(record)}${seed} · ${playoffFinishLabel(result.teamFinish)}`}
        </p>
        {result.teamRun.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {result.teamRun.map((game) => {
              const { outcome, score, opponent } = gameResult(game, team.id);
              return (
                <li key={game.id} className="flex items-center gap-3 rounded-md border p-2.5">
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded font-display font-bold',
                      outcome === 'W'
                        ? 'bg-green-500/15 text-green-700 dark:text-green-400'
                        : 'bg-red-500/15 text-red-700 dark:text-red-400'
                    )}
                  >
                    {outcome}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {game.playoffRound === null ? '' : ROUND_NAMES[game.playoffRound]}
                    </span>
                    <span className="block text-sm font-semibold">{`${outcome} ${score} ${opponent}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {seasonCard !== undefined && <SeasonShareSection card={seasonCard} />}
      <StartSeasonAction year={result.nextYear} leaving={leaving} />
    </div>
  );
}
