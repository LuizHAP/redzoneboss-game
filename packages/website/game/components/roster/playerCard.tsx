import {
  User,
  DollarSign,
  Calendar,
  Star,
  Activity,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';

import { Card, CardContent } from '@game/components/ui/card/card';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  age: number;
  height: number;
  weight: number;
  college: string;
  experience: number;
  overallRating: number;
  salary: number;
  contractYears: number;
  status:
    | 'active'
    | 'inactive'
    | 'injured_reserve'
    | 'practice_squad'
    | 'free_agent'
    | 'suspended'
    | 'retired';
  isStarter: boolean;
  depthChartPosition: number | null;
}

interface PlayerCardProps {
  player: Player;
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  onClick?: (player: Player) => void;
  compact?: boolean;
}

// Format height from inches to feet and inches
function formatHeight(inches: number): string {
  const feet = Math.floor(inches / 12);
  const remainingInches = inches % 12;
  return `${feet}'${remainingInches}"`;
}

// Format salary to readable string
function formatSalary(salary: number): string {
  if (salary >= 1000000) {
    return `$${(salary / 1000000).toFixed(1)}M`;
  }
  if (salary >= 1000) {
    return `$${(salary / 1000).toFixed(0)}K`;
  }
  return `$${salary}`;
}

// Get rating color based on value
function getRatingColor(rating: number): string {
  if (rating >= 90) return 'text-yellow-400';
  if (rating >= 80) return 'text-green-400';
  if (rating >= 70) return 'text-blue-400';
  if (rating >= 60) return 'text-orange-400';
  return 'text-red-400';
}

// Get status badge styling
function getStatusStyle(status: Player['status']): { bg: string; text: string; label: string } {
  switch (status) {
    case 'active':
      return { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Active' };
    case 'inactive':
      return { bg: 'bg-gray-500/20', text: 'text-gray-400', label: 'Inactive' };
    case 'injured_reserve':
      return { bg: 'bg-red-500/20', text: 'text-red-400', label: 'IR' };
    case 'practice_squad':
      return { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'PS' };
    case 'free_agent':
      return { bg: 'bg-purple-500/20', text: 'text-purple-400', label: 'FA' };
    case 'suspended':
      return { bg: 'bg-orange-500/20', text: 'text-orange-400', label: 'SUS' };
    default:
      return { bg: 'bg-gray-500/20', text: 'text-gray-400', label: status };
  }
}

export function PlayerCard({
  player,
  teamPrimaryColor,
  teamSecondaryColor,
  onClick,
  compact = false,
}: PlayerCardProps) {
  const teamText = useTeamTextColor();
  const statusStyle = getStatusStyle(player.status);
  const isInjured = player.status === 'injured_reserve';

  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-lg bg-background/50 p-2 transition-all',
          onClick && 'cursor-pointer hover:bg-background/80'
        )}
        onClick={() => onClick?.(player)}
        data-testid={`player-card-${player.id}`}
      >
        {/* Number Badge */}
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{
            backgroundColor: teamPrimaryColor,
            color: teamText(teamSecondaryColor, teamPrimaryColor),
          }}
        >
          {player.number}
        </div>

        {/* Player Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">
              {player.firstName} {player.lastName}
            </span>
            {player.isStarter && (
              <Star className="h-3 w-3 text-yellow-400 shrink-0" fill="currentColor" />
            )}
            {isInjured && <AlertCircle className="h-3 w-3 text-red-400 shrink-0" />}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{player.position}</span>
            <span>|</span>
            <span className={getRatingColor(player.overallRating)}>{player.overallRating} OVR</span>
          </div>
        </div>

        {/* Status & Chevron */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-medium',
              statusStyle.bg,
              statusStyle.text
            )}
          >
            {statusStyle.label}
          </span>
          {onClick && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
        </div>
      </div>
    );
  }

  return (
    <Card
      className={cn(
        'overflow-hidden transition-all',
        onClick && 'cursor-pointer hover:border-primary/50 hover:shadow-lg'
      )}
      onClick={() => onClick?.(player)}
      data-testid={`player-card-${player.id}`}
    >
      {/* Header with team colors */}
      <div
        className="flex items-center gap-3 p-4"
        style={{
          background: `linear-gradient(135deg, ${teamPrimaryColor}30 0%, ${teamSecondaryColor}15 100%)`,
          borderBottom: `2px solid ${teamPrimaryColor}40`,
        }}
      >
        {/* Jersey Number */}
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-bold shadow-md"
          style={{
            backgroundColor: teamPrimaryColor,
            color: teamText(teamSecondaryColor, teamPrimaryColor),
          }}
        >
          #{player.number}
        </div>

        {/* Player Name & Position */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold truncate">
              {player.firstName} {player.lastName}
            </h3>
            {player.isStarter && (
              <span title="Starter">
                <Star className="h-4 w-4 text-yellow-400 shrink-0" fill="currentColor" />
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className="font-medium"
              style={{ color: teamText(teamPrimaryColor, undefined, 0.19) }}
            >
              {player.position}
            </span>
            {player.isStarter && (
              <>
                <span>|</span>
                <span>Depth #{player.depthChartPosition}</span>
              </>
            )}
          </div>
        </div>

        {/* Rating Badge */}
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-lg px-3 py-1',
            'bg-background/80 backdrop-blur-sm'
          )}
        >
          <span className={cn('text-xl font-bold', getRatingColor(player.overallRating))}>
            {player.overallRating}
          </span>
          <span className="text-xs text-muted-foreground">OVR</span>
        </div>
      </div>

      <CardContent className="p-4">
        {/* Status Badge */}
        <div className="flex items-center gap-2 mb-3">
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium',
              statusStyle.bg,
              statusStyle.text
            )}
          >
            {statusStyle.label}
          </span>
          {isInjured && (
            <span className="flex items-center gap-1 text-xs text-red-400">
              <AlertCircle className="h-3 w-3" />
              Injured Reserve
            </span>
          )}
        </div>

        {/* Player Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Physical Info */}
          <div className="rounded-lg bg-background/50 p-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <User className="h-3 w-3" />
              Physical
            </div>
            <div className="space-y-0.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Height</span>
                <span className="font-medium">{formatHeight(player.height)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Weight</span>
                <span className="font-medium">{player.weight} lbs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Age</span>
                <span className="font-medium">{player.age}</span>
              </div>
            </div>
          </div>

          {/* Contract Info */}
          <div className="rounded-lg bg-background/50 p-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <DollarSign className="h-3 w-3" />
              Contract
            </div>
            <div className="space-y-0.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Salary</span>
                <span className="font-medium">{formatSalary(player.salary)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Years</span>
                <span className="font-medium">{player.contractYears}yr</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Exp</span>
                <span className="font-medium">{player.experience}yr</span>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-3 pt-3 border-t border-border/50">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <Calendar className="h-3 w-3" />
            Background
          </div>
          <p className="text-sm text-muted-foreground truncate">{player.college}</p>
        </div>

        {/* Click Indicator */}
        {onClick && (
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-center gap-1 text-xs text-muted-foreground">
            <Activity className="h-3 w-3" />
            Click for details and actions
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default PlayerCard;
