import { Medal, TrendingUp, TrendingDown, ChevronUp, ChevronDown } from 'lucide-react';
import * as React from 'react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@game/components/ui/card/card';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
interface RankedTeam {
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
  conferenceRank: number | null;
  rank: number;
  winPercentage: string;
  pointDifferential: number;
}

interface LeagueRankingsProps {
  rankings: RankedTeam[];
  conferenceFilter?: 'AFC' | 'NFC' | null;
  onConferenceFilterChange?: (conference: 'AFC' | 'NFC' | null) => void;
  onTeamClick?: (teamId: string) => void;
}

export function LeagueRankings({
  rankings,
  conferenceFilter,
  onConferenceFilterChange,
  onTeamClick,
}: LeagueRankingsProps) {
  const teamText = useTeamTextColor();
  const [sortColumn, setSortColumn] = React.useState<
    'rank' | 'wins' | 'pct' | 'pf' | 'pa' | 'diff'
  >('rank');
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>('asc');

  const filteredRankings = React.useMemo(() => {
    const filtered = conferenceFilter
      ? rankings.filter((t) => t.conference === conferenceFilter)
      : rankings;

    // Apply sorting
    return [...filtered].sort((a, b) => {
      let comparison = 0;
      switch (sortColumn) {
        case 'rank':
          comparison = a.rank - b.rank;
          break;
        case 'wins':
          comparison = (b.wins ?? 0) - (a.wins ?? 0);
          break;
        case 'pct':
          comparison = parseFloat(b.winPercentage) - parseFloat(a.winPercentage);
          break;
        case 'pf':
          comparison = (b.pointsFor ?? 0) - (a.pointsFor ?? 0);
          break;
        case 'pa':
          comparison = (a.pointsAgainst ?? 0) - (b.pointsAgainst ?? 0);
          break;
        case 'diff':
          comparison = b.pointDifferential - a.pointDifferential;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [rankings, conferenceFilter, sortColumn, sortDirection]);

  const handleSort = (column: typeof sortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ column }: { column: typeof sortColumn }) => {
    if (sortColumn !== column) return null;
    return sortDirection === 'asc' ? (
      <ChevronUp className="h-3 w-3" />
    ) : (
      <ChevronDown className="h-3 w-3" />
    );
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-yellow-500 text-yellow-900">
          <Medal className="h-4 w-4" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-300 text-gray-700">
          <Medal className="h-4 w-4" />
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-amber-100">
          <Medal className="h-4 w-4" />
        </div>
      );
    }
    return (
      <div className="flex h-6 w-6 items-center justify-center rounded text-sm font-bold text-muted-foreground">
        {rank}
      </div>
    );
  };

  if (!rankings || rankings.length === 0) {
    return (
      <Card data-testid="league-rankings">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Medal className="h-4 w-4" />
            League Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No rankings data available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="league-rankings">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Medal className="h-4 w-4" />
              League Rankings
            </CardTitle>
            <CardDescription>
              {filteredRankings.length} teams
              {conferenceFilter && ` in ${conferenceFilter}`}
            </CardDescription>
          </div>
          {onConferenceFilterChange && (
            <div className="flex gap-1">
              <button
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  !conferenceFilter
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/80'
                }`}
                onClick={() => onConferenceFilterChange(null)}
              >
                All
              </button>
              <button
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  conferenceFilter === 'AFC'
                    ? 'bg-red-500 text-white'
                    : 'bg-muted hover:bg-muted/80'
                }`}
                onClick={() => onConferenceFilterChange('AFC')}
              >
                AFC
              </button>
              <button
                className={`px-3 py-1 text-xs rounded-full transition-colors ${
                  conferenceFilter === 'NFC'
                    ? 'bg-blue-500 text-white'
                    : 'bg-muted hover:bg-muted/80'
                }`}
                onClick={() => onConferenceFilterChange('NFC')}
              >
                NFC
              </button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th
                  className="text-left py-2 px-2 cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('rank')}
                >
                  <span className="flex items-center gap-1">
                    # <SortIcon column="rank" />
                  </span>
                </th>
                <th className="text-left py-2 px-2">Team</th>
                <th
                  className="text-center py-2 px-2 cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('wins')}
                >
                  <span className="flex items-center justify-center gap-1">
                    W-L-T <SortIcon column="wins" />
                  </span>
                </th>
                <th
                  className="text-center py-2 px-2 cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('pct')}
                >
                  <span className="flex items-center justify-center gap-1">
                    PCT <SortIcon column="pct" />
                  </span>
                </th>
                <th
                  className="text-center py-2 px-2 cursor-pointer hover:text-foreground hidden sm:table-cell"
                  onClick={() => handleSort('pf')}
                >
                  <span className="flex items-center justify-center gap-1">
                    PF <SortIcon column="pf" />
                  </span>
                </th>
                <th
                  className="text-center py-2 px-2 cursor-pointer hover:text-foreground hidden sm:table-cell"
                  onClick={() => handleSort('pa')}
                >
                  <span className="flex items-center justify-center gap-1">
                    PA <SortIcon column="pa" />
                  </span>
                </th>
                <th
                  className="text-center py-2 px-2 cursor-pointer hover:text-foreground"
                  onClick={() => handleSort('diff')}
                >
                  <span className="flex items-center justify-center gap-1">
                    +/- <SortIcon column="diff" />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRankings.map((team, index) => (
                <tr
                  key={team.teamId}
                  className={`border-b last:border-0 transition-colors ${
                    onTeamClick ? 'hover:bg-muted/50 cursor-pointer' : ''
                  } ${index < 7 ? 'bg-green-500/5' : ''} ${
                    index >= filteredRankings.length - 4 ? 'bg-red-500/5' : ''
                  }`}
                  onClick={() => onTeamClick?.(team.teamId)}
                >
                  <td className="py-2 px-2">{getRankBadge(team.rank)}</td>
                  <td className="py-2 px-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: team.primaryColor,
                          color: teamText(team.secondaryColor, team.primaryColor),
                        }}
                      >
                        {team.abbreviation}
                      </div>
                      <div>
                        <div className="font-medium">
                          {team.teamCity} {team.teamName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {team.conference} {team.division}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-center py-2 px-2 font-medium">
                    {team.wins ?? 0}-{team.losses ?? 0}-{team.ties ?? 0}
                  </td>
                  <td className="text-center py-2 px-2">{team.winPercentage}%</td>
                  <td className="text-center py-2 px-2 hidden sm:table-cell">
                    {team.pointsFor ?? 0}
                  </td>
                  <td className="text-center py-2 px-2 hidden sm:table-cell">
                    {team.pointsAgainst ?? 0}
                  </td>
                  <td className="text-center py-2 px-2">
                    {team.pointDifferential > 0 ? (
                      <span className="flex items-center justify-center gap-1 text-green-500">
                        <TrendingUp className="h-3 w-3" />+{team.pointDifferential}
                      </span>
                    ) : team.pointDifferential < 0 ? (
                      <span className="flex items-center justify-center gap-1 text-red-500">
                        <TrendingDown className="h-3 w-3" />
                        {team.pointDifferential}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default LeagueRankings;
