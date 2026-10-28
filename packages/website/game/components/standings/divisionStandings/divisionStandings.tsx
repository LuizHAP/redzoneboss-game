import { divisionOrder } from '@endzone/shared/utils/divisionOrder/divisionOrder';

import { DivisionBlock } from './components/divisionBlock/divisionBlock';
import type { DivisionStandingsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

const DIVISIONS = ['East', 'North', 'South', 'West'] as const;

export function DivisionStandings({
  standings,
  selectedConference,
  teamId,
  onTeamClick,
}: DivisionStandingsProps) {
  const { conferenceNames, conferenceFullNames } = useLeagueIdentity();
  const conferences = selectedConference ? [selectedConference] : (['AFC', 'NFC'] as const);

  if (Object.keys(standings).length === 0) {
    return (
      <div data-testid="division-standings">
        <HqBlock title="Division standings">
          <p className="py-4 text-center text-sm text-muted-foreground">
            No standings data available
          </p>
        </HqBlock>
      </div>
    );
  }

  return (
    <div data-testid="division-standings" className="grid gap-4 lg:grid-cols-2 [&>section]:min-w-0">
      {conferences.map((conference) => (
        <section
          key={conference}
          aria-labelledby={`conference-${conference}`}
          className="flex flex-col gap-4"
        >
          <h2
            id={`conference-${conference}`}
            className="font-display text-xl font-bold uppercase sm:text-2xl"
          >
            {conferenceFullNames[conference]}
          </h2>
          {DIVISIONS.map((division) => (
            <DivisionBlock
              key={division}
              title={`${conferenceNames[conference]} ${division}`}
              teams={[...(standings[conference]?.[division] ?? [])].sort(divisionOrder)}
              teamId={teamId}
              {...(onTeamClick !== undefined && { onTeamClick })}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
