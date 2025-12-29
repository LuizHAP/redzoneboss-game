import * as React from 'react';
import { Users, Star, Target, Shield, ArrowUpDown, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PlayerStats {
  playerId: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  teamId: string | null;
  overallRating: number;
  age: number;
  experience: number;
  teamName: string | null;
  teamCity: string | null;
  teamAbbreviation: string | null;
  teamPrimaryColor: string | null;
  gamesPlayed: number | null;
  passingYards: number | null;
  passingTouchdowns: number | null;
  interceptions: number | null;
  completions: number | null;
  attempts: number | null;
  rushingYards: number | null;
  rushingTouchdowns: number | null;
  carries: number | null;
  receivingYards: number | null;
  receivingTouchdowns: number | null;
  receptions: number | null;
  targets: number | null;
  tackles: number | null;
  sacks: number | null;
  forcedFumbles: number | null;
  defensiveInterceptions: number | null;
  fieldGoalsMade: number | null;
  fieldGoalsAttempted: number | null;
}

interface PlayerPerformanceProps {
  players: PlayerStats[];
  isLoading?: boolean;
  onPlayerClick?: (playerId: string) => void;
}

// Position groups for filtering
const POSITION_GROUPS = {
  QB: 'Quarterback',
  RB: 'Running Back',
  WR: 'Wide Receiver',
  TE: 'Tight End',
  OL: 'Offensive Line',
  DL: 'Defensive Line',
  LB: 'Linebacker',
  DB: 'Defensive Back',
  K: 'Kicker',
  P: 'Punter',
} as const;

const POSITION_GROUP_MAPPING: Record<string, keyof typeof POSITION_GROUPS> = {
  QB: 'QB',
  RB: 'RB',
  FB: 'RB',
  WR: 'WR',
  TE: 'TE',
  LT: 'OL',
  LG: 'OL',
  C: 'OL',
  RG: 'OL',
  RT: 'OL',
  DE: 'DL',
  DT: 'DL',
  NT: 'DL',
  OLB: 'LB',
  ILB: 'LB',
  MLB: 'LB',
  CB: 'DB',
  FS: 'DB',
  SS: 'DB',
  K: 'K',
  P: 'P',
  LS: 'OL',
};

export function PlayerPerformance({
  players,
  isLoading = false,
  onPlayerClick,
}: PlayerPerformanceProps) {
  const [positionFilter, setPositionFilter] = React.useState<string>('all');
  const [sortBy, setSortBy] = React.useState<string>('overallRating');
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>('desc');

  const filteredPlayers = React.useMemo(() => {
    let filtered = [...players];

    // Apply position filter
    if (positionFilter !== 'all') {
      filtered = filtered.filter((p) => {
        const group = POSITION_GROUP_MAPPING[p.position];
        return group === positionFilter;
      });
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aVal: number = 0;
      let bVal: number = 0;

      switch (sortBy) {
        case 'overallRating':
          aVal = a.overallRating ?? 0;
          bVal = b.overallRating ?? 0;
          break;
        case 'passingYards':
          aVal = a.passingYards ?? 0;
          bVal = b.passingYards ?? 0;
          break;
        case 'rushingYards':
          aVal = a.rushingYards ?? 0;
          bVal = b.rushingYards ?? 0;
          break;
        case 'receivingYards':
          aVal = a.receivingYards ?? 0;
          bVal = b.receivingYards ?? 0;
          break;
        case 'tackles':
          aVal = a.tackles ?? 0;
          bVal = b.tackles ?? 0;
          break;
        case 'sacks':
          aVal = a.sacks ?? 0;
          bVal = b.sacks ?? 0;
          break;
        case 'touchdowns':
          aVal =
            (a.passingTouchdowns ?? 0) +
            (a.rushingTouchdowns ?? 0) +
            (a.receivingTouchdowns ?? 0);
          bVal =
            (b.passingTouchdowns ?? 0) +
            (b.rushingTouchdowns ?? 0) +
            (b.receivingTouchdowns ?? 0);
          break;
      }

      return sortDirection === 'desc' ? bVal - aVal : aVal - bVal;
    });

    return filtered.slice(0, 25); // Top 25 players
  }, [players, positionFilter, sortBy, sortDirection]);

  const getPositionStats = (player: PlayerStats) => {
    const group = POSITION_GROUP_MAPPING[player.position];

    switch (group) {
      case 'QB':
        const completionPct =
          player.attempts && player.attempts > 0
            ? ((player.completions ?? 0) / player.attempts * 100).toFixed(1)
            : '0.0';
        return (
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">YDS:</span>{' '}
              <span className="font-medium">{player.passingYards ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">TD:</span>{' '}
              <span className="font-medium text-green-500">
                {player.passingTouchdowns ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">INT:</span>{' '}
              <span className="font-medium text-red-500">
                {player.interceptions ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">CMP%:</span>{' '}
              <span className="font-medium">{completionPct}%</span>
            </div>
          </div>
        );
      case 'RB':
        const ypc =
          player.carries && player.carries > 0
            ? ((player.rushingYards ?? 0) / player.carries).toFixed(1)
            : '0.0';
        return (
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">YDS:</span>{' '}
              <span className="font-medium">{player.rushingYards ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">TD:</span>{' '}
              <span className="font-medium text-green-500">
                {player.rushingTouchdowns ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">CAR:</span>{' '}
              <span className="font-medium">{player.carries ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">YPC:</span>{' '}
              <span className="font-medium">{ypc}</span>
            </div>
          </div>
        );
      case 'WR':
      case 'TE':
        const ypr =
          player.receptions && player.receptions > 0
            ? ((player.receivingYards ?? 0) / player.receptions).toFixed(1)
            : '0.0';
        return (
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">YDS:</span>{' '}
              <span className="font-medium">{player.receivingYards ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">TD:</span>{' '}
              <span className="font-medium text-green-500">
                {player.receivingTouchdowns ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">REC:</span>{' '}
              <span className="font-medium">{player.receptions ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">YPR:</span>{' '}
              <span className="font-medium">{ypr}</span>
            </div>
          </div>
        );
      case 'DL':
      case 'LB':
      case 'DB':
        return (
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">TKL:</span>{' '}
              <span className="font-medium">{player.tackles ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">SCK:</span>{' '}
              <span className="font-medium text-green-500">
                {player.sacks ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">FF:</span>{' '}
              <span className="font-medium">{player.forcedFumbles ?? 0}</span>
            </div>
            <div>
              <span className="text-muted-foreground">INT:</span>{' '}
              <span className="font-medium text-blue-500">
                {player.defensiveInterceptions ?? 0}
              </span>
            </div>
          </div>
        );
      case 'K':
        const fgPct =
          player.fieldGoalsAttempted && player.fieldGoalsAttempted > 0
            ? (
                ((player.fieldGoalsMade ?? 0) / player.fieldGoalsAttempted) *
                100
              ).toFixed(1)
            : '0.0';
        return (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">FG:</span>{' '}
              <span className="font-medium">
                {player.fieldGoalsMade ?? 0}/{player.fieldGoalsAttempted ?? 0}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">FG%:</span>{' '}
              <span className="font-medium">{fgPct}%</span>
            </div>
          </div>
        );
      default:
        return (
          <div className="text-xs text-muted-foreground">
            {player.gamesPlayed ?? 0} games played
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <Card data-testid="player-performance">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Player Performance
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

  return (
    <Card data-testid="player-performance">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4" />
              Player Performance
            </CardTitle>
            <CardDescription>Top {filteredPlayers.length} players</CardDescription>
          </div>
          <div className="flex gap-2">
            <Select value={positionFilter} onValueChange={setPositionFilter}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <Filter className="h-3 w-3 mr-1" />
                <SelectValue placeholder="Position" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Positions</SelectItem>
                {Object.entries(POSITION_GROUPS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <ArrowUpDown className="h-3 w-3 mr-1" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overallRating">Rating</SelectItem>
                <SelectItem value="passingYards">Pass Yards</SelectItem>
                <SelectItem value="rushingYards">Rush Yards</SelectItem>
                <SelectItem value="receivingYards">Rec Yards</SelectItem>
                <SelectItem value="tackles">Tackles</SelectItem>
                <SelectItem value="sacks">Sacks</SelectItem>
                <SelectItem value="touchdowns">Touchdowns</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredPlayers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No players found matching the criteria
          </p>
        ) : (
          <div className="space-y-2">
            {filteredPlayers.map((player, index) => (
              <div
                key={player.playerId}
                className={`rounded-lg border p-3 transition-colors ${
                  onPlayerClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                }`}
                onClick={() => onPlayerClick?.(player.playerId)}
              >
                <div className="flex items-center gap-3">
                  {/* Rank Badge */}
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-bold shrink-0">
                    {index + 1}
                  </div>

                  {/* Team Badge */}
                  {player.teamAbbreviation && (
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: player.teamPrimaryColor || '#666',
                        color: '#fff',
                      }}
                    >
                      {player.teamAbbreviation}
                    </div>
                  )}

                  {/* Player Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">
                        {player.firstName} {player.lastName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        #{player.number}
                      </span>
                      <span className="px-1.5 py-0.5 text-xs rounded bg-muted">
                        {player.position}
                      </span>
                    </div>
                    <div className="mt-1">{getPositionStats(player)}</div>
                  </div>

                  {/* Rating Badge */}
                  <div className="flex items-center gap-1 shrink-0">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span className="text-lg font-bold">{player.overallRating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default PlayerPerformance;
