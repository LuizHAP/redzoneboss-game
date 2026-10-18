import { Users, Star, Trophy, TrendingUp, Target } from 'lucide-react';
import { useQueryState, parseAsString } from 'nuqs';
import * as React from 'react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@game/components/ui/card/card';
import { useFranchise } from '@game/lib/franchise';
import type { StatLeader, StatLeadersRead } from '@game/server/data/stats/types';

type PlayerSeasonStats = StatLeader;

type StatCategory =
  | 'passingYards'
  | 'passingTouchdowns'
  | 'rushingYards'
  | 'rushingTouchdowns'
  | 'receivingYards'
  | 'receivingTouchdowns'
  | 'tackles'
  | 'sacks'
  | 'interceptions'
  | 'fieldGoalsMade'
  | 'extraPointsMade'
  | 'puntYards';

interface PlayerPerformanceProps {
  leaders: StatLeadersRead | null;
  isLoading?: boolean;
  onPlayerClick?: (playerId: string) => void;
}

export function PlayerPerformance({
  leaders: statLeaders,
  isLoading = false,
  onPlayerClick,
}: PlayerPerformanceProps) {
  const { selectedFranchise } = useFranchise();
  const [activeCategoryString, setActiveCategoryString] = useQueryState(
    'subTab',
    parseAsString.withDefault('passingYards')
  );

  const categories: { key: StatCategory; label: string; icon: React.ReactNode; statKey: string }[] =
    [
      {
        key: 'passingYards',
        label: 'Passing Yards',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'passingYards',
      },
      {
        key: 'passingTouchdowns',
        label: 'Passing TDs',
        icon: <TrendingUp className="h-4 w-4" />,
        statKey: 'passingTouchdowns',
      },
      {
        key: 'rushingYards',
        label: 'Rushing Yards',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'rushingYards',
      },
      {
        key: 'rushingTouchdowns',
        label: 'Rushing TDs',
        icon: <TrendingUp className="h-4 w-4" />,
        statKey: 'rushingTouchdowns',
      },
      {
        key: 'receivingYards',
        label: 'Receiving Yards',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'receivingYards',
      },
      {
        key: 'receivingTouchdowns',
        label: 'Receiving TDs',
        icon: <TrendingUp className="h-4 w-4" />,
        statKey: 'receivingTouchdowns',
      },
      {
        key: 'tackles',
        label: 'Tackles',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'tackles',
      },
      { key: 'sacks', label: 'Sacks', icon: <TrendingUp className="h-4 w-4" />, statKey: 'sacks' },
      {
        key: 'interceptions',
        label: 'Interceptions',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'defensiveInterceptions',
      },
      {
        key: 'fieldGoalsMade',
        label: 'Field Goals',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'fieldGoalsMade',
      },
      {
        key: 'extraPointsMade',
        label: 'Extra Points',
        icon: <TrendingUp className="h-4 w-4" />,
        statKey: 'extraPointsMade',
      },
      {
        key: 'puntYards',
        label: 'Net Punting Yards',
        icon: <Trophy className="h-4 w-4" />,
        statKey: 'puntYards',
      },
    ];

  const activeCategory = (categories.find((c) => c.key === activeCategoryString)?.key ||
    'passingYards') as StatCategory;

  if (isLoading) {
    return (
      <Card data-testid="player-performance">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Stat Leaders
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

  if (!statLeaders) {
    return (
      <Card data-testid="player-performance">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Stat Leaders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">No stat data available</p>
        </CardContent>
      </Card>
    );
  }

  const currentCategory = categories.find((c) => c.key === activeCategory);
  const currentLeaders = statLeaders[activeCategory] || [];
  const currentStatKey = currentCategory?.statKey || 'passingYards';
  const userPlayerToShow = statLeaders?.userTeamPlayer?.[activeCategory];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2">
        {categories.map((category) => (
          <button
            type="button"
            key={category.key}
            onClick={() => {
              void setActiveCategoryString(category.key);
            }}
            className={`p-2 rounded-lg border text-xs font-medium transition-colors flex flex-col items-center gap-1 ${
              activeCategory === category.key
                ? 'bg-primary text-primary-foreground border-primary'
                : 'hover:bg-muted/50'
            }`}
          >
            {category.icon}
            <span className="hidden sm:inline">{category.label}</span>
            <span className="sm:hidden">{category.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            {currentCategory?.icon}
            {currentCategory?.label} Leaders
          </CardTitle>
          <CardDescription>Top 10 players this season</CardDescription>
        </CardHeader>
        <CardContent>
          {currentLeaders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No players found for this category
            </p>
          ) : (
            <div className="space-y-2">
              {currentLeaders.map((player: PlayerSeasonStats, index: number) => {
                const statValue = player[
                  currentCategory?.statKey as keyof PlayerSeasonStats
                ] as number;

                return (
                  <div
                    key={player.playerId}
                    role={onPlayerClick ? 'button' : undefined}
                    tabIndex={onPlayerClick ? 0 : undefined}
                    onKeyDown={
                      onPlayerClick
                        ? (e) => e.key === 'Enter' && onPlayerClick(player.playerId)
                        : undefined
                    }
                    className={`rounded-lg border p-3 transition-colors ${
                      onPlayerClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                    } ${selectedFranchise && player.teamId === selectedFranchise.id ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => onPlayerClick?.(player.playerId)}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold shrink-0 ${
                          index === 0
                            ? 'bg-yellow-500 text-white'
                            : index === 1
                              ? 'bg-gray-400 text-white'
                              : index === 2
                                ? 'bg-orange-600 text-white'
                                : 'bg-muted'
                        }`}
                      >
                        {index + 1}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{player.playerName}</span>
                          <span className="px-1.5 py-0.5 text-xs rounded bg-muted">
                            {player.position}
                          </span>
                          {player.teamCity && (
                            <span
                              className="px-1.5 py-0.5 text-xs rounded text-white font-medium"
                              style={{
                                backgroundColor: player.teamPrimaryColor || '#666',
                              }}
                            >
                              {player.teamAbbreviation || player.teamCity}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {player.teamCity} {player.teamName} • {player.gamesPlayed} games
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-0.5 shrink-0">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span className="text-2xl font-bold">{statValue}</span>
                        </div>
                        {currentCategory?.key.includes('Yards') && player.gamesPlayed > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {(statValue / player.gamesPlayed).toFixed(1)}/game
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {userPlayerToShow && (
                <>
                  <div className="border-t my-4" />
                  <div className="rounded-lg border-2 border-primary p-3 bg-primary/5">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-primary">Your Player</span>
                    </div>
                    <div
                      key={userPlayerToShow.playerId}
                      role={onPlayerClick ? 'button' : undefined}
                      tabIndex={onPlayerClick ? 0 : undefined}
                      onKeyDown={
                        onPlayerClick
                          ? (e) => e.key === 'Enter' && onPlayerClick(userPlayerToShow.playerId)
                          : undefined
                      }
                      className={`rounded-lg border bg-card p-3 transition-colors ${
                        onPlayerClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                      }`}
                      onClick={() => onPlayerClick?.(userPlayerToShow.playerId)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shrink-0">
                          #{userPlayerToShow.rank}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{userPlayerToShow.playerName}</span>
                            <span className="px-1.5 py-0.5 text-xs rounded bg-muted">
                              {userPlayerToShow.position}
                            </span>
                            {userPlayerToShow.teamCity && (
                              <span
                                className="px-1.5 py-0.5 text-xs rounded text-white font-medium"
                                style={{
                                  backgroundColor: userPlayerToShow.teamPrimaryColor || '#666',
                                }}
                              >
                                {userPlayerToShow.teamAbbreviation || userPlayerToShow.teamCity}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {userPlayerToShow.teamCity} {userPlayerToShow.teamName} •{' '}
                            {userPlayerToShow.gamesPlayed} games
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500" />
                            <span className="text-2xl font-bold">
                              {(userPlayerToShow[
                                currentStatKey as keyof PlayerSeasonStats
                              ] as number) || 0}
                            </span>
                          </div>
                          {currentCategory?.key.includes('Yards') &&
                            userPlayerToShow.gamesPlayed > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {(
                                  ((userPlayerToShow[
                                    currentStatKey as keyof PlayerSeasonStats
                                  ] as number) || 0) / userPlayerToShow.gamesPlayed
                                ).toFixed(1)}
                                /game
                              </span>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PlayerPerformance;
