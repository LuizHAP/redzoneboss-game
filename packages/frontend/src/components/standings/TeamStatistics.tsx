import { BarChart3, Target, Zap, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';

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

interface SeasonStats {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionRank: number | null;
  conferenceRank: number | null;
}

interface AggregateStats {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  turnovers: number;
  firstDowns: number;
  thirdDownConversions: number;
  thirdDownAttempts: number;
  penalties: number;
  penaltyYards: number;
  gamesPlayed: number;
}

interface TeamStatisticsProps {
  team: TeamInfo | null;
  seasonStats: SeasonStats[] | null;
  aggregateStats: AggregateStats | null;
  isLoading?: boolean;
}

export function TeamStatistics({
  team,
  seasonStats,
  aggregateStats,
  isLoading = false,
}: TeamStatisticsProps) {
  const currentSeasonStats = seasonStats?.[0] ?? null;
  const gamesPlayed = aggregateStats?.gamesPlayed ?? 0;

  const getPerGameAverage = (total: number): string => {
    if (gamesPlayed === 0) return '0.0';
    return (total / gamesPlayed).toFixed(1);
  };

  const getThirdDownPct = (): string => {
    if (!aggregateStats || aggregateStats.thirdDownAttempts === 0) return '0.0';
    return (
      (aggregateStats.thirdDownConversions / aggregateStats.thirdDownAttempts) *
      100
    ).toFixed(1);
  };

  const getFieldGoalPct = (): string => {
    if (!aggregateStats || aggregateStats.fieldGoalsAttempted === 0) return '0.0';
    return (
      (aggregateStats.fieldGoalsMade / aggregateStats.fieldGoalsAttempted) *
      100
    ).toFixed(1);
  };

  if (isLoading) {
    return (
      <Card data-testid="team-statistics">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" />
            Team Statistics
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

  if (!team) {
    return (
      <Card data-testid="team-statistics">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" />
            Team Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Select a team to view statistics
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="team-statistics">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold shrink-0"
            style={{
              backgroundColor: team.primaryColor,
              color: team.secondaryColor,
            }}
          >
            {team.abbreviation}
          </div>
          <div>
            <CardTitle className="text-base">
              {team.city} {team.name}
            </CardTitle>
            <CardDescription>
              {team.conference} {team.division} | {gamesPlayed} Games Played
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Record Summary */}
          {currentSeasonStats && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-background/50 p-3 text-center">
                <p className="text-2xl font-bold text-green-500">
                  {currentSeasonStats.wins}
                </p>
                <p className="text-xs text-muted-foreground">Wins</p>
              </div>
              <div className="rounded-lg bg-background/50 p-3 text-center">
                <p className="text-2xl font-bold text-red-500">
                  {currentSeasonStats.losses}
                </p>
                <p className="text-xs text-muted-foreground">Losses</p>
              </div>
              <div className="rounded-lg bg-background/50 p-3 text-center">
                <p className="text-2xl font-bold text-muted-foreground">
                  {currentSeasonStats.ties}
                </p>
                <p className="text-xs text-muted-foreground">Ties</p>
              </div>
            </div>
          )}

          {/* Scoring */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Target className="h-4 w-4" style={{ color: team.primaryColor }} />
              <span className="text-sm font-medium">Scoring</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3">
                <p
                  className="text-xl font-bold"
                  style={{ color: team.primaryColor }}
                >
                  {currentSeasonStats?.pointsFor ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Points For</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {getPerGameAverage(currentSeasonStats?.pointsFor ?? 0)} PPG
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold text-red-500">
                  {currentSeasonStats?.pointsAgainst ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Points Against</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {getPerGameAverage(currentSeasonStats?.pointsAgainst ?? 0)} PPG
                </p>
              </div>
            </div>
          </div>

          {/* Offense */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4" style={{ color: team.primaryColor }} />
              <span className="text-sm font-medium">Offense</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-background/50 p-2 text-center">
                <p className="text-lg font-bold">
                  {aggregateStats?.totalYards ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Total Yards</p>
              </div>
              <div className="rounded-lg bg-background/50 p-2 text-center">
                <p className="text-lg font-bold">
                  {aggregateStats?.passingYards ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Pass Yards</p>
              </div>
              <div className="rounded-lg bg-background/50 p-2 text-center">
                <p className="text-lg font-bold">
                  {aggregateStats?.rushingYards ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Rush Yards</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <div className="rounded-lg bg-background/50 p-2 text-center">
                <p className="text-lg font-bold">
                  {aggregateStats?.firstDowns ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">First Downs</p>
              </div>
              <div className="rounded-lg bg-background/50 p-2 text-center">
                <p className="text-lg font-bold">{getThirdDownPct()}%</p>
                <p className="text-xs text-muted-foreground">3rd Down %</p>
              </div>
            </div>
          </div>

          {/* Turnovers & Penalties */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle
                className="h-4 w-4"
                style={{ color: team.primaryColor }}
              />
              <span className="text-sm font-medium">Turnovers & Penalties</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-red-500/20 p-3">
                <p className="text-xl font-bold text-red-500">
                  {aggregateStats?.turnovers ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Turnovers</p>
              </div>
              <div className="rounded-lg border border-yellow-500/20 p-3">
                <p className="text-xl font-bold text-yellow-500">
                  {aggregateStats?.penalties ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">Penalties</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {aggregateStats?.penaltyYards ?? 0} yards
                </p>
              </div>
            </div>
          </div>

          {/* Special Teams - Field Goals */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Target
                className="h-4 w-4"
                style={{ color: team.primaryColor }}
              />
              <span className="text-sm font-medium">Special Teams</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3">
                <p
                  className="text-xl font-bold"
                  style={{ color: team.primaryColor }}
                >
                  {aggregateStats?.fieldGoalsMade ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">FG Made</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {aggregateStats?.fieldGoalsAttempted ?? 0} ATT
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold text-muted-foreground">
                  {getFieldGoalPct()}%
                </p>
                <p className="text-xs text-muted-foreground">FG Percentage</p>
              </div>
            </div>
          </div>

          {/* Per Game Averages */}
          {gamesPlayed > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BarChart3
                  className="h-4 w-4"
                  style={{ color: team.primaryColor }}
                />
                <span className="text-sm font-medium">Per Game Averages</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border p-2 text-center">
                  <p
                    className="text-lg font-bold"
                    style={{ color: team.primaryColor }}
                  >
                    {getPerGameAverage(aggregateStats?.totalYards ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">YPG</p>
                </div>
                <div className="rounded-lg border p-2 text-center">
                  <p
                    className="text-lg font-bold"
                    style={{ color: team.primaryColor }}
                  >
                    {getPerGameAverage(aggregateStats?.passingYards ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">Pass YPG</p>
                </div>
                <div className="rounded-lg border p-2 text-center">
                  <p
                    className="text-lg font-bold"
                    style={{ color: team.primaryColor }}
                  >
                    {getPerGameAverage(aggregateStats?.rushingYards ?? 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">Rush YPG</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default TeamStatistics;
