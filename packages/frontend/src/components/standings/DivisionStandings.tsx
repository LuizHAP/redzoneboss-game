import * as React from 'react';
import { Trophy, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface TeamStanding {
  teamId: string;
  teamName: string;
  teamCity: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface DivisionStandingsProps {
  standings: Record<string, Record<string, TeamStanding[]>>;
  selectedConference?: 'AFC' | 'NFC' | null;
  onTeamClick?: (teamId: string) => void;
}

export function DivisionStandings({
  standings,
  selectedConference,
  onTeamClick,
}: DivisionStandingsProps) {
  const conferences = selectedConference
    ? [selectedConference]
    : (['AFC', 'NFC'] as const);
  const divisions = ['North', 'South', 'East', 'West'] as const;

  const getWinPercentage = (team: TeamStanding): string => {
    const wins = team.wins ?? 0;
    const losses = team.losses ?? 0;
    const ties = team.ties ?? 0;
    const total = wins + losses + ties;
    if (total === 0) return '.000';
    return (wins / total).toFixed(3).slice(1);
  };

  const getPointDiff = (team: TeamStanding): number => {
    return (team.pointsFor ?? 0) - (team.pointsAgainst ?? 0);
  };

  const getPointDiffDisplay = (team: TeamStanding) => {
    const diff = getPointDiff(team);
    if (diff > 0) {
      return (
        <span className="flex items-center gap-1 text-green-500">
          <TrendingUp className="h-3 w-3" />+{diff}
        </span>
      );
    } else if (diff < 0) {
      return (
        <span className="flex items-center gap-1 text-red-500">
          <TrendingDown className="h-3 w-3" />
          {diff}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-muted-foreground">
        <Minus className="h-3 w-3" />0
      </span>
    );
  };

  if (!standings || Object.keys(standings).length === 0) {
    return (
      <Card data-testid="division-standings">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4" />
            Division Standings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No standings data available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div data-testid="division-standings" className="space-y-6">
      {conferences.map((conference) => (
        <div key={conference}>
          <h2
            className="text-xl font-bold mb-4 flex items-center gap-2"
            style={{
              color: conference === 'AFC' ? '#dc3545' : '#007bff',
            }}
          >
            <Trophy className="h-5 w-5" />
            {conference}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {divisions.map((division) => {
              const divisionTeams = standings[conference]?.[division] ?? [];
              const sortedTeams = [...divisionTeams].sort((a, b) => {
                // Sort by wins first, then by point differential
                const winsA = a.wins ?? 0;
                const winsB = b.wins ?? 0;
                if (winsB !== winsA) return winsB - winsA;
                return getPointDiff(b) - getPointDiff(a);
              });

              return (
                <Card key={`${conference}-${division}`}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      {conference} {division}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      {/* Header Row */}
                      <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground px-2 py-1 border-b">
                        <div className="col-span-5">Team</div>
                        <div className="col-span-2 text-center">W-L-T</div>
                        <div className="col-span-2 text-center">PCT</div>
                        <div className="col-span-3 text-center">+/-</div>
                      </div>
                      {/* Team Rows */}
                      {sortedTeams.map((team, index) => (
                        <div
                          key={team.teamId}
                          className={`grid grid-cols-12 gap-1 items-center px-2 py-2 rounded-md transition-colors ${
                            onTeamClick
                              ? 'hover:bg-muted/50 cursor-pointer'
                              : ''
                          } ${index === 0 ? 'bg-muted/30' : ''}`}
                          onClick={() => onTeamClick?.(team.teamId)}
                        >
                          <div className="col-span-5 flex items-center gap-2">
                            <div
                              className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold shrink-0"
                              style={{
                                backgroundColor: team.primaryColor,
                                color: team.secondaryColor,
                              }}
                            >
                              {index + 1}
                            </div>
                            <div className="truncate">
                              <span className="font-medium text-sm">
                                {team.abbreviation}
                              </span>
                              <span className="hidden sm:inline text-xs text-muted-foreground ml-1">
                                {team.teamName}
                              </span>
                            </div>
                          </div>
                          <div className="col-span-2 text-center text-sm font-medium">
                            {team.wins ?? 0}-{team.losses ?? 0}-{team.ties ?? 0}
                          </div>
                          <div className="col-span-2 text-center text-sm">
                            {getWinPercentage(team)}
                          </div>
                          <div className="col-span-3 text-center text-sm">
                            {getPointDiffDisplay(team)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default DivisionStandings;
