import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { ByeViewProps } from './types';

import { eliminationLine } from '@game/lib/career/eliminationLine';
import { seasonFinishLine } from '@game/lib/career/seasonFinishLine';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

function copyOf({ team, season, record, reason, lastResult }: ByeViewProps, conference: string) {
  const week = season.currentWeek;
  switch (reason) {
    case 'awaitingPlayoffs':
      return {
        headline: 'Regular season over',
        line: `${seasonFinishLine(team, record, conference)} Start the playoffs to lock in the seeds.`,
      };
    case 'missedPlayoffs':
      return {
        headline: 'Missed the playoffs',
        line: `${seasonFinishLine(team, record, conference)} The playoffs go on without you.`,
      };
    case 'eliminated':
      return {
        headline: 'Season over',
        line: `${eliminationLine(team, lastResult)} The playoffs go on.`,
      };
    case 'bye': {
      const round = roundOfWeek(season.totalWeeks, week);
      return {
        headline: 'Bye week',
        line:
          round === null
            ? `${team.city} is off in Week ${week}. The rest of the league plays on.`
            : `${team.city} rests through the ${ROUND_NAMES[round]} as the 1 seed. The rest of the playoffs go on.`,
      };
    }
  }
}

export function ByeView(props: ByeViewProps) {
  const conference = useLeagueIdentity().conferenceNames[props.team.conference];
  const { headline, line } = copyOf(props, conference);

  return (
    <div className="space-y-2 py-2 text-center">
      <p className="font-display text-5xl font-bold uppercase">{headline}</p>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">{line}</p>
    </div>
  );
}
