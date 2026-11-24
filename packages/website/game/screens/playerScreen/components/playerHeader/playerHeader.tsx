'use client';

import Link from 'next/link';

import type { PlayerHeaderProps } from './types';

import { PlayerPhoto } from '@game/components/roster/playerPhoto/playerPhoto';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Card } from '@game/components/ui/card/card';
import { ordinal } from '@game/lib/players/ordinal';
import { POSITION_NAMES } from '@game/lib/players/positionNames';
import { teamFullName } from '@game/lib/teamNames/teamNames';
import { gamePaths } from '@game/navigation/gamePaths';

export function PlayerHeader({ player, team, headline }: PlayerHeaderProps) {
  const name = `${player.firstName} ${player.lastName}`;
  const details = [
    `Age ${player.age}`,
    `${ordinal(player.experience + 1)} season`,
    player.college,
  ].join(' · ');

  return (
    <Card className="flex flex-wrap items-center gap-5 p-5">
      <PlayerPhoto player={player} size="lg" />
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1.5">
        <span className="text-[13px] text-muted-foreground">
          #{player.number} · {POSITION_NAMES[player.position] ?? player.position}
        </span>
        <h1 className="font-display text-3xl font-bold uppercase leading-tight">{name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {team && (
            <>
              <TeamMark team={team} size="xs" className="h-5 w-5" />
              <Link
                href={gamePaths.standingsTeam(team.id)}
                className="font-semibold text-foreground hover:underline"
              >
                {teamFullName(team)}
              </Link>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{details}</span>
        </div>
      </div>
      <dl className="flex gap-7">
        {headline.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse items-center">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </dt>
            <dd className="font-display text-4xl font-bold leading-none tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
