/**
 * Player Stats Panel Component
 *
 * Displays real-time player and team statistics
 * during game simulation.
 */

import type { TeamSimulationStats } from '@endzone/shared/types/simulation';
import { BarChart3, TrendingUp, Target, Shield, Goal } from 'lucide-react';
import * as React from 'react';

import { Card, CardHeader, CardTitle, CardContent } from '@game/components/ui/card/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@game/components/ui/tabs/tabs';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

interface PlayerStatsPanelProps {
  /** Home team info */
  homeTeam: TeamInfo | null;
  /** Away team info */
  awayTeam: TeamInfo | null;
  /** Home team stats */
  homeTeamStats: TeamSimulationStats | null;
  /** Away team stats */
  awayTeamStats: TeamSimulationStats | null;
  /** Player stats */
  playerStats: unknown[];
  /** Optional className */
  className?: string;
}

export function PlayerStatsPanel({
  homeTeam,
  awayTeam,
  homeTeamStats,
  awayTeamStats,
  className,
}: PlayerStatsPanelProps) {
  const [activeTab, setActiveTab] = React.useState<
    'team' | 'passing' | 'rushing' | 'defense' | 'kicking'
  >('team');

  return (
    <Card className={cn('h-full flex flex-col', className)} data-testid="player-stats-panel">
      <CardHeader className="pb-2 border-b border-white/10">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <BarChart3 className="h-5 w-5 text-primary" />
          Game Statistics
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0">
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            trackEvent('feature_used', { feature: 'live.player_stats_tab' });
            setActiveTab(v as typeof activeTab);
          }}
        >
          <TabsList className="w-full justify-start px-4 py-2 border-b border-white/10 bg-transparent rounded-none h-auto flex-wrap gap-1">
            <TabsTrigger value="team" className="text-xs">
              <BarChart3 className="h-3 w-3 mr-1" />
              Team
            </TabsTrigger>
            <TabsTrigger value="passing" className="text-xs">
              <Target className="h-3 w-3 mr-1" />
              Passing
            </TabsTrigger>
            <TabsTrigger value="rushing" className="text-xs">
              <TrendingUp className="h-3 w-3 mr-1" />
              Rushing
            </TabsTrigger>
            <TabsTrigger value="defense" className="text-xs">
              <Shield className="h-3 w-3 mr-1" />
              Defense
            </TabsTrigger>
            <TabsTrigger value="kicking" className="text-xs">
              <Goal className="h-3 w-3 mr-1" />
              Kicking
            </TabsTrigger>
          </TabsList>

          <div className="p-4 overflow-y-auto">
            <TabsContent value="team" className="m-0">
              <TeamStatsComparison
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeStats={homeTeamStats}
                awayStats={awayTeamStats}
              />
            </TabsContent>

            <TabsContent value="passing" className="m-0">
              <CategoryStats
                title="Passing Leaders"
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeStats={homeTeamStats}
                awayStats={awayTeamStats}
                statLabels={['Comp/Att', 'Yards', 'TDs', 'INTs']}
                homeValues={[
                  `${homeTeamStats?.passingCompletions ?? 0}/${homeTeamStats?.passingAttempts ?? 0}`,
                  homeTeamStats?.passingYards ?? 0,
                  homeTeamStats?.passingTouchdowns ?? 0,
                  0,
                ]}
                awayValues={[
                  `${awayTeamStats?.passingCompletions ?? 0}/${awayTeamStats?.passingAttempts ?? 0}`,
                  awayTeamStats?.passingYards ?? 0,
                  awayTeamStats?.passingTouchdowns ?? 0,
                  0,
                ]}
              />
            </TabsContent>

            <TabsContent value="rushing" className="m-0">
              <CategoryStats
                title="Rushing Leaders"
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeStats={homeTeamStats}
                awayStats={awayTeamStats}
                statLabels={['Attempts', 'Yards', 'Avg', 'TDs']}
                homeValues={[
                  homeTeamStats?.rushingAttempts ?? 0,
                  homeTeamStats?.rushingYards ?? 0,
                  homeTeamStats?.rushingAttempts !== undefined && homeTeamStats.rushingAttempts > 0
                    ? (homeTeamStats.rushingYards / homeTeamStats.rushingAttempts).toFixed(1)
                    : '0.0',
                  homeTeamStats?.rushingTouchdowns ?? 0,
                ]}
                awayValues={[
                  awayTeamStats?.rushingAttempts ?? 0,
                  awayTeamStats?.rushingYards ?? 0,
                  awayTeamStats?.rushingAttempts !== undefined && awayTeamStats.rushingAttempts > 0
                    ? (awayTeamStats.rushingYards / awayTeamStats.rushingAttempts).toFixed(1)
                    : '0.0',
                  awayTeamStats?.rushingTouchdowns ?? 0,
                ]}
              />
            </TabsContent>

            <TabsContent value="defense" className="m-0">
              <CategoryStats
                title="Defensive Stats"
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeStats={homeTeamStats}
                awayStats={awayTeamStats}
                statLabels={['Sacks', 'Turnovers', 'Penalties', 'Pen Yds']}
                homeValues={[
                  homeTeamStats?.sacksRecorded ?? 0,
                  homeTeamStats?.turnovers ?? 0,
                  homeTeamStats?.penalties ?? 0,
                  homeTeamStats?.penaltyYards ?? 0,
                ]}
                awayValues={[
                  awayTeamStats?.sacksRecorded ?? 0,
                  awayTeamStats?.turnovers ?? 0,
                  awayTeamStats?.penalties ?? 0,
                  awayTeamStats?.penaltyYards ?? 0,
                ]}
              />
            </TabsContent>

            <TabsContent value="kicking" className="m-0">
              <CategoryStats
                title="Kicking Stats"
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeStats={homeTeamStats}
                awayStats={awayTeamStats}
                statLabels={['FG Made/Att', 'FG%', 'Punts', 'Red Zone FG']}
                homeValues={[
                  `${homeTeamStats?.fieldGoalsMade ?? 0}/${homeTeamStats?.fieldGoalAttempts ?? 0}`,
                  homeTeamStats?.fieldGoalAttempts !== undefined &&
                  homeTeamStats.fieldGoalAttempts > 0
                    ? (
                        (homeTeamStats.fieldGoalsMade / homeTeamStats.fieldGoalAttempts) *
                        100
                      ).toFixed(0)
                    : '0%',
                  homeTeamStats?.punts ?? 0,
                  homeTeamStats?.redZoneFieldGoals ?? 0,
                ]}
                awayValues={[
                  `${awayTeamStats?.fieldGoalsMade ?? 0}/${awayTeamStats?.fieldGoalAttempts ?? 0}`,
                  awayTeamStats?.fieldGoalAttempts !== undefined &&
                  awayTeamStats.fieldGoalAttempts > 0
                    ? (
                        (awayTeamStats.fieldGoalsMade / awayTeamStats.fieldGoalAttempts) *
                        100
                      ).toFixed(0)
                    : '0%',
                  awayTeamStats?.punts ?? 0,
                  awayTeamStats?.redZoneFieldGoals ?? 0,
                ]}
              />
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
}

interface TeamStatsComparisonProps {
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  homeStats: TeamSimulationStats | null;
  awayStats: TeamSimulationStats | null;
}

function TeamStatsComparison({
  homeTeam,
  awayTeam,
  homeStats,
  awayStats,
}: TeamStatsComparisonProps) {
  const teamText = useTeamTextColor();
  const stats = [
    {
      label: 'Total Yards',
      home: homeStats?.totalYards ?? 0,
      away: awayStats?.totalYards ?? 0,
    },
    {
      label: 'Passing Yards',
      home: homeStats?.passingYards ?? 0,
      away: awayStats?.passingYards ?? 0,
    },
    {
      label: 'Rushing Yards',
      home: homeStats?.rushingYards ?? 0,
      away: awayStats?.rushingYards ?? 0,
    },
    {
      label: 'Total TDs',
      home:
        (homeStats?.passingTouchdowns ?? 0) +
        (homeStats?.rushingTouchdowns ?? 0) +
        (homeStats?.returnTouchdowns ?? 0),
      away:
        (awayStats?.passingTouchdowns ?? 0) +
        (awayStats?.rushingTouchdowns ?? 0) +
        (awayStats?.returnTouchdowns ?? 0),
    },
    {
      label: 'First Downs',
      home: homeStats?.firstDowns ?? 0,
      away: awayStats?.firstDowns ?? 0,
    },
    {
      label: '3rd Down Conv',
      home: `${homeStats?.thirdDownConversions ?? 0}/${homeStats?.thirdDownAttempts ?? 0}`,
      away: `${awayStats?.thirdDownConversions ?? 0}/${awayStats?.thirdDownAttempts ?? 0}`,
    },
    {
      label: 'Total Plays',
      home: homeStats?.totalPlays ?? 0,
      away: awayStats?.totalPlays ?? 0,
    },
    {
      label: 'Turnovers',
      home: homeStats?.turnovers ?? 0,
      away: awayStats?.turnovers ?? 0,
    },
    {
      label: 'Penalties',
      home: `${homeStats?.penalties ?? 0} (${homeStats?.penaltyYards ?? 0} yds)`,
      away: `${awayStats?.penalties ?? 0} (${awayStats?.penaltyYards ?? 0} yds)`,
    },
  ];

  const homeColor = homeTeam?.primaryColor ?? '#00d9ff';
  const awayColor = awayTeam?.primaryColor ?? '#00ff88';

  return (
    <div className="space-y-3">
      {/* Team Headers */}
      <div className="flex items-center justify-between text-sm font-bold">
        <div
          className="flex items-center gap-2"
          style={{ color: teamText(awayColor, undefined, 0.19) }}
        >
          <div
            className="w-6 h-6 rounded flex items-center justify-center text-xs"
            style={{ backgroundColor: `${awayColor}30` }}
          >
            {awayTeam?.abbreviation ?? 'AW'}
          </div>
          {awayTeam?.name ?? 'Away'}
        </div>
        <div
          className="flex items-center gap-2"
          style={{ color: teamText(homeColor, undefined, 0.19) }}
        >
          {homeTeam?.name ?? 'Home'}
          <div
            className="w-6 h-6 rounded flex items-center justify-center text-xs"
            style={{ backgroundColor: `${homeColor}30` }}
          >
            {homeTeam?.abbreviation ?? 'HM'}
          </div>
        </div>
      </div>

      {/* Stats Bars */}
      {stats.map((stat) => (
        <StatBar
          key={stat.label}
          label={stat.label}
          homeValue={stat.home}
          awayValue={stat.away}
          homeColor={homeColor}
          awayColor={awayColor}
        />
      ))}
    </div>
  );
}

interface StatBarProps {
  label: string;
  homeValue: number | string;
  awayValue: number | string;
  homeColor: string;
  awayColor: string;
}

function StatBar({ label, homeValue, awayValue, homeColor, awayColor }: StatBarProps) {
  // Calculate percentages for numeric values
  const homeNum =
    typeof homeValue === 'number' ? homeValue : parseFloat(homeValue.split('/')[0] ?? '0') || 0;
  const awayNum =
    typeof awayValue === 'number' ? awayValue : parseFloat(awayValue.split('/')[0] ?? '0') || 0;
  const total = homeNum + awayNum || 1;
  const homePercent = (homeNum / total) * 100;
  const awayPercent = (awayNum / total) * 100;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{awayValue}</span>
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{homeValue}</span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden bg-black/40">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${awayPercent}%`, backgroundColor: awayColor }}
        />
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${homePercent}%`, backgroundColor: homeColor }}
        />
      </div>
    </div>
  );
}

interface CategoryStatsProps {
  title: string;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  homeStats: TeamSimulationStats | null;
  awayStats: TeamSimulationStats | null;
  statLabels: string[];
  homeValues: (string | number)[];
  awayValues: (string | number)[];
}

// The table header's bg-black/40 over each theme's page
const STATS_HEADER_SURFACE = { light: '#999999', dark: '#0a0a0a' };

function CategoryStats({
  title,
  homeTeam,
  awayTeam,
  statLabels,
  homeValues,
  awayValues,
}: CategoryStatsProps) {
  const teamText = useTeamTextColor();
  const homeColor = homeTeam?.primaryColor ?? '#00d9ff';
  const awayColor = awayTeam?.primaryColor ?? '#00ff88';

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-foreground">{title}</h3>

      {/* Stats Table */}
      <div className="rounded-lg overflow-hidden border border-white/10">
        {/* Header */}
        <div className="grid grid-cols-3 bg-black/40 text-xs font-medium text-muted-foreground">
          <div
            className="p-2 text-center border-r border-white/10"
            style={{ color: teamText(awayColor, STATS_HEADER_SURFACE) }}
          >
            {awayTeam?.abbreviation ?? 'AWAY'}
          </div>
          <div className="p-2 text-center border-r border-white/10">STAT</div>
          <div
            className="p-2 text-center"
            style={{ color: teamText(homeColor, STATS_HEADER_SURFACE) }}
          >
            {homeTeam?.abbreviation ?? 'HOME'}
          </div>
        </div>

        {/* Stats Rows */}
        {statLabels.map((label, i) => (
          <div key={label} className="grid grid-cols-3 text-sm border-t border-white/10">
            <div className="p-2 text-center font-bold text-foreground border-r border-white/10">
              {awayValues[i]}
            </div>
            <div className="p-2 text-center text-muted-foreground text-xs border-r border-white/10">
              {label}
            </div>
            <div className="p-2 text-center font-bold text-foreground">{homeValues[i]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PlayerStatsPanel;
