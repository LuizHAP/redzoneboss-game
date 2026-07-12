import { Users, Trophy, Star, TrendingUp } from 'lucide-react';
import * as React from 'react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card/card';

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  age: number;
  overallRating: number;
  salary: number;
}

interface RosterSummaryProps {
  roster: Player[];
  teamPrimaryColor: string;
  teamSecondaryColor: string;
}

// Position group mappings
const POSITION_GROUPS: Record<string, string[]> = {
  Offense: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'],
  Defense: ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'],
  'Special Teams': ['K', 'P', 'LS'],
};

// Get group for a position
function getPositionGroup(position: string): string {
  for (const [group, positions] of Object.entries(POSITION_GROUPS)) {
    if (positions.includes(position)) {
      return group;
    }
  }
  return 'Other';
}

export function RosterSummary({
  roster,
  teamPrimaryColor,
  teamSecondaryColor,
}: RosterSummaryProps) {
  // Calculate roster statistics
  const rosterStats = React.useMemo(() => {
    if (roster.length === 0) {
      return {
        totalPlayers: 0,
        avgRating: 0,
        avgAge: 0,
        topPlayers: [],
        positionBreakdown: {},
        groupBreakdown: {},
      };
    }

    const totalRating = roster.reduce((sum, p) => sum + p.overallRating, 0);
    const totalAge = roster.reduce((sum, p) => sum + p.age, 0);

    // Position breakdown
    const positionBreakdown: Record<string, Player[]> = {};
    roster.forEach((player) => {
      if (!positionBreakdown[player.position]) {
        positionBreakdown[player.position] = [];
      }
      const players = positionBreakdown[player.position];
      if (players) {
        players.push(player);
      }
    });

    // Group breakdown (Offense/Defense/Special Teams)
    const groupBreakdown: Record<string, number> = {
      Offense: 0,
      Defense: 0,
      'Special Teams': 0,
    };
    roster.forEach((player) => {
      const group = getPositionGroup(player.position);
      if (group in groupBreakdown) {
        const count = groupBreakdown[group];
        if (count !== undefined) {
          groupBreakdown[group] = count + 1;
        }
      }
    });

    // Top 5 players by rating
    const topPlayers = [...roster].sort((a, b) => b.overallRating - a.overallRating).slice(0, 5);

    return {
      totalPlayers: roster.length,
      avgRating: Math.round(totalRating / roster.length),
      avgAge: Math.round((totalAge / roster.length) * 10) / 10,
      topPlayers,
      positionBreakdown,
      groupBreakdown,
    };
  }, [roster]);

  if (roster.length === 0) {
    return (
      <Card data-testid="roster-summary">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Roster Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">No roster data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="roster-summary" className="md:col-span-2">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4" />
          Roster Summary
        </CardTitle>
        <CardDescription>{rosterStats.totalPlayers} active players</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Quick Stats Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-background/50 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                <Star className="h-3.5 w-3.5" />
              </div>
              <p className="text-xl font-bold">{rosterStats.avgRating}</p>
              <p className="text-xs text-muted-foreground">Avg Rating</p>
            </div>
            <div className="rounded-lg bg-background/50 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
              </div>
              <p className="text-xl font-bold">{rosterStats.avgAge}</p>
              <p className="text-xs text-muted-foreground">Avg Age</p>
            </div>
            <div className="rounded-lg bg-background/50 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                <Users className="h-3.5 w-3.5" />
              </div>
              <p className="text-xl font-bold">{rosterStats.totalPlayers}</p>
              <p className="text-xs text-muted-foreground">Total Players</p>
            </div>
          </div>

          {/* Group Breakdown */}
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(rosterStats.groupBreakdown).map(([group, count]) => (
              <div
                key={group}
                className="rounded-lg border p-2 text-center"
                style={{
                  borderColor: `${teamPrimaryColor}40`,
                }}
              >
                <p className="text-lg font-bold" style={{ color: teamPrimaryColor }}>
                  {count}
                </p>
                <p className="text-xs text-muted-foreground">{group}</p>
              </div>
            ))}
          </div>

          {/* Top Players */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="h-4 w-4" style={{ color: teamPrimaryColor }} />
              <span className="text-sm font-medium">Top Rated Players</span>
            </div>
            <div className="space-y-2">
              {rosterStats.topPlayers.map((player, index) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between rounded-lg bg-background/50 p-2"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: teamPrimaryColor,
                        color: teamSecondaryColor,
                      }}
                    >
                      #{player.number}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {player.firstName} {player.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">{player.position}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: `${teamPrimaryColor}20`,
                        color: teamPrimaryColor,
                      }}
                    >
                      {player.overallRating} OVR
                    </span>
                    {index === 0 && <Trophy className="h-4 w-4 text-yellow-500" />}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Position Breakdown Grid */}
          <div>
            <p className="text-sm font-medium mb-2">By Position</p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {Object.entries(rosterStats.positionBreakdown)
                .sort((a, b) => b[1].length - a[1].length)
                .slice(0, 12)
                .map(([position, players]) => (
                  <div key={position} className="rounded-lg bg-background/50 p-2 text-center">
                    <p className="text-sm font-bold">{players.length}</p>
                    <p className="text-xs text-muted-foreground">{position}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default RosterSummary;
