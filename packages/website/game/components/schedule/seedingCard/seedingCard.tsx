import { Medal, Star } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@game/components/ui/card/card';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import type { PlayoffSeedingRead } from '@game/server/data/season/types';

type Team = PlayoffSeedingRead['afc'][number];

export interface SeedingCardProps {
  conference: 'AFC' | 'NFC';
  seeding: Team[];
  teamPrimaryColor: string;
  userTeamId?: string;
}

export function SeedingCard({
  conference,
  seeding,
  teamPrimaryColor,
  userTeamId,
}: SeedingCardProps) {
  const teamText = useTeamTextColor();
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <span
            className="px-2 py-0.5 rounded text-xs font-bold text-white"
            style={{ backgroundColor: teamPrimaryColor }}
          >
            {conference}
          </span>
          Playoff Seeding
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {seeding.map((team, index) => {
            const seed = team.seed ?? index + 1;
            const isUserTeam = team.teamId === userTeamId;
            const record = `${team.wins ?? 0}-${team.losses ?? 0}${(team.ties ?? 0) > 0 ? `-${team.ties}` : ''}`;

            return (
              <div
                key={team.teamId}
                className="flex items-center gap-3 p-2 rounded-lg"
                style={{
                  backgroundColor: isUserTeam ? `${team.primaryColor}15` : undefined,
                  boxShadow: isUserTeam ? `0 0 0 2px ${team.primaryColor}` : undefined,
                }}
              >
                {/* Seed Number */}
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
                  style={{
                    backgroundColor: seed === 1 ? '#ffc107' : `${teamPrimaryColor}20`,
                    color: seed === 1 ? '#000' : teamText(teamPrimaryColor, undefined, 0.125),
                  }}
                >
                  {seed}
                </div>

                {/* Team Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-semibold text-sm truncate"
                      style={{ color: teamText(team.primaryColor, undefined, 0.08) }}
                    >
                      {team.abbreviation}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {team.teamCity} {team.teamName}
                    </span>
                    {team.type === 'division_winner' && seed <= 4 && (
                      <span title="Division Winner">
                        <Medal className="h-3 w-3 text-yellow-500 shrink-0" />
                      </span>
                    )}
                    {seed === 1 && (
                      <span title="#1 Seed - Bye Week">
                        <Star className="h-3 w-3 text-yellow-500 shrink-0" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Record */}
                <span className="text-xs text-muted-foreground">{record}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
