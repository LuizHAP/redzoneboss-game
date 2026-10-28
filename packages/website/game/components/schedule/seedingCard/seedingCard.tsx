import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';

import { seedNote } from './seedNote';
import type { SeedingCardProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { recordLabel } from '@game/lib/career/recordLabel';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { cn } from '@game/lib/utils';

export function SeedingCard({ conference, seeding, userTeamId }: SeedingCardProps) {
  const { conferenceNames } = useLeagueIdentity();

  return (
    <HqBlock
      title={`${conferenceNames[conference]} seeds`}
      meta={ROUND_NAMES.wild_card}
      bodyClassName="p-0"
    >
      <ol>
        {seeding.map((team, index) => {
          const seed = team.seed ?? index + 1;
          const isOwn = team.teamId === userTeamId;
          return (
            <li
              key={team.teamId}
              aria-current={isOwn ? 'true' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-2.5 border-t px-4 first:border-t-0',
                isOwn && 'bg-primary/10'
              )}
            >
              <span className="w-5 font-display font-bold text-muted-foreground">{seed}</span>
              <TeamMark
                team={{
                  city: team.teamCity,
                  name: team.teamName,
                  abbreviation: team.abbreviation,
                  primaryColor: team.primaryColor,
                  secondaryColor: team.secondaryColor,
                  logoUrl: team.logoUrl,
                }}
                size="xs"
                className="h-6 w-6"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {team.teamCity} {team.teamName}
              </span>
              {isOwn && (
                <span className="rounded bg-primary px-1 text-[10px] font-bold uppercase text-primary-foreground">
                  You
                </span>
              )}
              <span className="text-[13px] text-muted-foreground">{seedNote(seed, seeding)}</span>
              <span className="w-16 text-right tabular-nums">
                {recordLabel({
                  wins: team.wins ?? 0,
                  losses: team.losses ?? 0,
                  ties: team.ties ?? 0,
                })}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="border-t px-4 py-3 text-xs text-muted-foreground">
        Seeds 1–4 won their division. The 1 seed rests this round.
      </p>
    </HqBlock>
  );
}
