import * as React from 'react';
import { Users, Star, Trophy, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { API_BASE_URL } from '@endzone/shared/constants/app';

interface PlayerSeasonStats {
  playerId: string;
  playerName: string;
  position: string;
  teamId: string | null;
  teamName: string | null;
  teamCity: string | null;
  teamAbbreviation: string | null;
  teamPrimaryColor: string | null;
  teamSecondaryColor: string | null;
  seasonId: string;
  gamesPlayed: number;
  passingYards: number;
  passingTouchdowns: number;
  interceptions: number;
  completions: number;
  attempts: number;
  rushingYards: number;
  rushingTouchdowns: number;
  carries: number;
  receivingYards: number;
  receivingTouchdowns: number;
  receptions: number;
  targets: number;
  tackles: number;
  sacks: number;
  forcedFumbles: number;
  defensiveInterceptions: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  extraPointsMade: number;
  extraPointsAttempted: number;
}

interface StatLeaders {
  passingYards: PlayerSeasonStats[];
  passingTouchdowns: PlayerSeasonStats[];
  rushingYards: PlayerSeasonStats[];
  rushingTouchdowns: PlayerSeasonStats[];
  receivingYards: PlayerSeasonStats[];
  receivingTouchdowns: PlayerSeasonStats[];
  tackles: PlayerSeasonStats[];
  sacks: PlayerSeasonStats[];
  interceptions: PlayerSeasonStats[];
  fieldGoalsMade: PlayerSeasonStats[];
}

interface PlayerPerformanceProps {
  players: any[];
  isLoading?: boolean;
  onPlayerClick?: (playerId: string) => void;
}

export function PlayerPerformance({
  isLoading: _isLoading = false,
  onPlayerClick,
}: PlayerPerformanceProps) {
  const [statLeaders, setStatLeaders] = React.useState<StatLeaders | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [activeCategory, setActiveCategory] = React.useState<keyof StatLeaders>('passingYards');

  React.useEffect(() => {
    const fetchStatLeaders = async () => {
      setIsLoading(true);
      try {
        // Get current season from API or use default
        const seasonRes = await fetch(`${API_BASE_URL}/schedule/season/current`);
        const seasonData = await seasonRes.json();
        const seasonId = seasonData.success && seasonData.data?.season?.id ? seasonData.data.season.id : 'season-2026';

        const res = await fetch(`${API_BASE_URL}/player-stats/leaders/${seasonId}?limit=10`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setStatLeaders(data.data);
          }
        }
      } catch (error) {
        console.error('Error fetching stat leaders:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStatLeaders();
  }, []);

  const categories: { key: keyof StatLeaders; label: string; icon: React.ReactNode; statKey: string }[] = [
    { key: 'passingYards', label: 'Passing Yards', icon: <Trophy className="h-4 w-4" />, statKey: 'passingYards' },
    { key: 'passingTouchdowns', label: 'Passing TDs', icon: <TrendingUp className="h-4 w-4" />, statKey: 'passingTouchdowns' },
    { key: 'rushingYards', label: 'Rushing Yards', icon: <Trophy className="h-4 w-4" />, statKey: 'rushingYards' },
    { key: 'rushingTouchdowns', label: 'Rushing TDs', icon: <TrendingUp className="h-4 w-4" />, statKey: 'rushingTouchdowns' },
    { key: 'receivingYards', label: 'Receiving Yards', icon: <Trophy className="h-4 w-4" />, statKey: 'receivingYards' },
    { key: 'receivingTouchdowns', label: 'Receiving TDs', icon: <TrendingUp className="h-4 w-4" />, statKey: 'receivingTouchdowns' },
    { key: 'tackles', label: 'Tackles', icon: <Trophy className="h-4 w-4" />, statKey: 'tackles' },
    { key: 'sacks', label: 'Sacks', icon: <TrendingUp className="h-4 w-4" />, statKey: 'sacks' },
    { key: 'interceptions', label: 'Interceptions', icon: <Trophy className="h-4 w-4" />, statKey: 'defensiveInterceptions' },
    { key: 'fieldGoalsMade', label: 'Field Goals', icon: <Trophy className="h-4 w-4" />, statKey: 'fieldGoalsMade' },
  ];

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
          <p className="text-sm text-muted-foreground text-center py-4">
            No stat data available
          </p>
        </CardContent>
      </Card>
    );
  }

  const currentLeaders = statLeaders[activeCategory] || [];
  const currentCategory = categories.find((c) => c.key === activeCategory);

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2">
        {categories.map((category) => (
          <button
            key={category.key}
            onClick={() => setActiveCategory(category.key)}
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

      {/* Leaders List */}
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
              {currentLeaders.map((player, index) => {
                const statValue = player[currentCategory?.statKey as keyof PlayerSeasonStats] as number;

                return (
                  <div
                    key={player.playerId}
                    className={`rounded-lg border p-3 transition-colors ${
                      onPlayerClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                    }`}
                    onClick={() => onPlayerClick?.(player.playerId)}
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Badge */}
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

                      {/* Player Info */}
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

                      {/* Stat Value */}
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PlayerPerformance;
