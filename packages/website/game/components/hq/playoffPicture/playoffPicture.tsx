import { playoffStatus } from './playoffStatus';
import type { PlayoffPictureProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { recordLabel } from '@game/lib/career/recordLabel';
import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

export function PlayoffPicture({ playoffs, teamId, conference: own }: PlayoffPictureProps) {
  const { conferenceNames } = useLeagueIdentity();
  const conferences = own === 'AFC' ? (['AFC', 'NFC'] as const) : (['NFC', 'AFC'] as const);

  return (
    <HqBlock
      title="Playoff picture"
      link={{ to: gamePaths.schedule, label: 'Bracket', feature: 'central.bracket' }}
      bodyClassName="p-0"
    >
      {conferences.map((conference) => (
        <div key={conference} className="pb-2">
          <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {conferenceNames[conference]}
          </p>
          <ul>
            {playoffs.seeds[conference].map((row) => {
              const isOwn = row.team.id === teamId;
              const status = playoffStatus(row, playoffs.round);
              return (
                <li
                  key={row.team.id}
                  aria-current={isOwn ? 'true' : undefined}
                  className={cn(
                    'flex items-center gap-2 px-4 py-1.5 text-sm',
                    isOwn && 'bg-primary/10',
                    row.finish !== null && row.finish !== 'champion' && 'opacity-60'
                  )}
                >
                  <span className="w-4 text-right text-xs text-muted-foreground">{row.seed}</span>
                  <TeamMark team={row.team} size="xs" className="h-5 w-5" />
                  <span className="min-w-0 flex-1 truncate font-display font-semibold uppercase">
                    {row.team.name}
                  </span>
                  {isOwn && (
                    <span className="rounded bg-primary px-1 text-[10px] font-bold uppercase text-primary-foreground">
                      You
                    </span>
                  )}
                  <span className="w-11 text-right tabular-nums">{recordLabel(row)}</span>
                  <span
                    className={cn(
                      'w-16 text-right font-display text-[11px] uppercase tracking-wider',
                      row.finish === null
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-muted-foreground',
                      status === 'Bye' && 'text-amber-600 dark:text-amber-400'
                    )}
                  >
                    {status}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="border-t px-4 py-3 text-xs text-muted-foreground">
        {playoffs.round === 'wild_card'
          ? 'Seeds 1–4 won their division. The 1 seed rests this round.'
          : 'Seeds 1–4 won their division. The top seed left hosts the lowest.'}
      </p>
    </HqBlock>
  );
}
