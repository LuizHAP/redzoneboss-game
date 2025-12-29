import * as React from 'react';
import { GitCompare, Trophy, Minus, TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string;
  division: string;
  primaryColor: string;
  secondaryColor: string;
}

interface TeamStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface HeadToHeadGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  scheduledDate: string;
  status: string;
}

interface TeamComparisonProps {
  team1: (TeamInfo & { stats: TeamStats | null }) | null;
  team2: (TeamInfo & { stats: TeamStats | null }) | null;
  headToHead: {
    team1Wins: number;
    team2Wins: number;
    ties: number;
    games: HeadToHeadGame[];
  } | null;
  isLoading?: boolean;
}

export function TeamComparison({
  team1,
  team2,
  headToHead,
  isLoading = false,
}: TeamComparisonProps) {
  const getComparisonClass = (val1: number, val2: number, higherIsBetter = true) => {
    if (val1 === val2) return 'text-muted-foreground';
    const isFirst = higherIsBetter ? val1 > val2 : val1 < val2;
    return isFirst ? 'text-green-500 font-bold' : 'text-muted-foreground';
  };

  const getPointDiff = (stats: TeamStats | null): number => {
    if (!stats) return 0;
    return stats.pointsFor - stats.pointsAgainst;
  };

  const getWinPct = (stats: TeamStats | null): string => {
    if (!stats) return '0.0';
    const total = stats.wins + stats.losses + stats.ties;
    if (total === 0) return '0.0';
    return ((stats.wins / total) * 100).toFixed(1);
  };

  if (isLoading) {
    return (
      <Card data-testid="team-comparison">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <GitCompare className="h-4 w-4" />
            Team Comparison
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!team1 || !team2) {
    return (
      <Card data-testid="team-comparison">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <GitCompare className="h-4 w-4" />
            Team Comparison
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Select two teams to compare their statistics
          </p>
        </CardContent>
      </Card>
    );
  }

  const stats1 = team1.stats;
  const stats2 = team2.stats;

  return (
    <Card data-testid="team-comparison">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <GitCompare className="h-4 w-4" />
          Team Comparison
        </CardTitle>
        <CardDescription>Head-to-head matchup analysis</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Team Headers */}
          <div className="grid grid-cols-3 gap-4 items-center">
            <div className="flex flex-col items-center gap-2">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-lg text-lg font-bold"
                style={{
                  backgroundColor: team1.primaryColor,
                  color: team1.secondaryColor,
                }}
              >
                {team1.abbreviation}
              </div>
              <div className="text-center">
                <p className="font-medium">{team1.city}</p>
                <p className="text-sm text-muted-foreground">{team1.name}</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">VS</p>
              {headToHead && (
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="text-2xl font-bold"
                    style={{ color: team1.primaryColor }}
                  >
                    {headToHead.team1Wins}
                  </span>
                  <span className="text-muted-foreground">-</span>
                  <span
                    className="text-2xl font-bold"
                    style={{ color: team2.primaryColor }}
                  >
                    {headToHead.team2Wins}
                  </span>
                </div>
              )}
              {headToHead && headToHead.ties > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {headToHead.ties} ties
                </p>
              )}
            </div>
            <div className="flex flex-col items-center gap-2">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-lg text-lg font-bold"
                style={{
                  backgroundColor: team2.primaryColor,
                  color: team2.secondaryColor,
                }}
              >
                {team2.abbreviation}
              </div>
              <div className="text-center">
                <p className="font-medium">{team2.city}</p>
                <p className="text-sm text-muted-foreground">{team2.name}</p>
              </div>
            </div>
          </div>

          {/* Stats Comparison */}
          <div className="space-y-3">
            {/* Record */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div
                className={`text-right text-lg ${getComparisonClass(
                  stats1?.wins ?? 0,
                  stats2?.wins ?? 0
                )}`}
              >
                {stats1?.wins ?? 0}-{stats1?.losses ?? 0}-{stats1?.ties ?? 0}
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Record
              </div>
              <div
                className={`text-left text-lg ${getComparisonClass(
                  stats2?.wins ?? 0,
                  stats1?.wins ?? 0
                )}`}
              >
                {stats2?.wins ?? 0}-{stats2?.losses ?? 0}-{stats2?.ties ?? 0}
              </div>
            </div>

            {/* Win Percentage */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div
                className={`text-right ${getComparisonClass(
                  parseFloat(getWinPct(stats1)),
                  parseFloat(getWinPct(stats2))
                )}`}
              >
                {getWinPct(stats1)}%
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Win %
              </div>
              <div
                className={`text-left ${getComparisonClass(
                  parseFloat(getWinPct(stats2)),
                  parseFloat(getWinPct(stats1))
                )}`}
              >
                {getWinPct(stats2)}%
              </div>
            </div>

            {/* Points For */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div
                className={`text-right ${getComparisonClass(
                  stats1?.pointsFor ?? 0,
                  stats2?.pointsFor ?? 0
                )}`}
              >
                {stats1?.pointsFor ?? 0}
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Points For
              </div>
              <div
                className={`text-left ${getComparisonClass(
                  stats2?.pointsFor ?? 0,
                  stats1?.pointsFor ?? 0
                )}`}
              >
                {stats2?.pointsFor ?? 0}
              </div>
            </div>

            {/* Points Against */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div
                className={`text-right ${getComparisonClass(
                  stats1?.pointsAgainst ?? 0,
                  stats2?.pointsAgainst ?? 0,
                  false
                )}`}
              >
                {stats1?.pointsAgainst ?? 0}
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Points Against
              </div>
              <div
                className={`text-left ${getComparisonClass(
                  stats2?.pointsAgainst ?? 0,
                  stats1?.pointsAgainst ?? 0,
                  false
                )}`}
              >
                {stats2?.pointsAgainst ?? 0}
              </div>
            </div>

            {/* Point Differential */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div className="text-right flex items-center justify-end gap-1">
                {getPointDiff(stats1) > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500" />
                ) : getPointDiff(stats1) < 0 ? (
                  <TrendingDown className="h-3 w-3 text-red-500" />
                ) : (
                  <Minus className="h-3 w-3 text-muted-foreground" />
                )}
                <span
                  className={
                    getPointDiff(stats1) > 0
                      ? 'text-green-500'
                      : getPointDiff(stats1) < 0
                      ? 'text-red-500'
                      : 'text-muted-foreground'
                  }
                >
                  {getPointDiff(stats1) > 0 ? '+' : ''}
                  {getPointDiff(stats1)}
                </span>
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Point Diff
              </div>
              <div className="text-left flex items-center gap-1">
                {getPointDiff(stats2) > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500" />
                ) : getPointDiff(stats2) < 0 ? (
                  <TrendingDown className="h-3 w-3 text-red-500" />
                ) : (
                  <Minus className="h-3 w-3 text-muted-foreground" />
                )}
                <span
                  className={
                    getPointDiff(stats2) > 0
                      ? 'text-green-500'
                      : getPointDiff(stats2) < 0
                      ? 'text-red-500'
                      : 'text-muted-foreground'
                  }
                >
                  {getPointDiff(stats2) > 0 ? '+' : ''}
                  {getPointDiff(stats2)}
                </span>
              </div>
            </div>

            {/* Division Rank */}
            <div className="grid grid-cols-3 items-center gap-4 py-2 border-b">
              <div
                className={`text-right ${getComparisonClass(
                  stats2?.divisionRank ?? 999,
                  stats1?.divisionRank ?? 999,
                  false
                )}`}
              >
                #{stats1?.divisionRank ?? '-'}
              </div>
              <div className="text-center text-xs text-muted-foreground">
                Division Rank
              </div>
              <div
                className={`text-left ${getComparisonClass(
                  stats1?.divisionRank ?? 999,
                  stats2?.divisionRank ?? 999,
                  false
                )}`}
              >
                #{stats2?.divisionRank ?? '-'}
              </div>
            </div>
          </div>

          {/* Recent Head-to-Head Games */}
          {headToHead && headToHead.games.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Recent Matchups</p>
              <div className="space-y-2">
                {headToHead.games.slice(0, 5).map((game) => {
                  const isTeam1Home = game.homeTeamId === team1.id;
                  const team1Score = isTeam1Home ? game.homeScore : game.awayScore;
                  const team2Score = isTeam1Home ? game.awayScore : game.homeScore;
                  const winner =
                    game.status === 'completed'
                      ? team1Score > team2Score
                        ? 'team1'
                        : team2Score > team1Score
                        ? 'team2'
                        : 'tie'
                      : null;

                  return (
                    <div
                      key={game.id}
                      className="flex items-center justify-between rounded-lg bg-background/50 p-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {new Date(game.scheduledDate).toLocaleDateString()}
                        </span>
                        {winner === 'team1' && (
                          <Trophy
                            className="h-3 w-3"
                            style={{ color: team1.primaryColor }}
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <span
                          className={
                            winner === 'team1'
                              ? 'font-bold'
                              : 'text-muted-foreground'
                          }
                          style={{
                            color: winner === 'team1' ? team1.primaryColor : undefined,
                          }}
                        >
                          {team1.abbreviation} {team1Score}
                        </span>
                        <span className="text-muted-foreground">-</span>
                        <span
                          className={
                            winner === 'team2'
                              ? 'font-bold'
                              : 'text-muted-foreground'
                          }
                          style={{
                            color: winner === 'team2' ? team2.primaryColor : undefined,
                          }}
                        >
                          {team2Score} {team2.abbreviation}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {winner === 'team2' && (
                          <Trophy
                            className="h-3 w-3"
                            style={{ color: team2.primaryColor }}
                          />
                        )}
                        <span className="text-xs text-muted-foreground">
                          {isTeam1Home ? `@ ${team1.abbreviation}` : `@ ${team2.abbreviation}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default TeamComparison;
