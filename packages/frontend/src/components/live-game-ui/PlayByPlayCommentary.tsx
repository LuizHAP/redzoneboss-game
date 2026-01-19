/**
 * Play-By-Play Commentary Component
 *
 * Renders a scrollable list of play events with
 * color-coded results and detailed descriptions.
 */

import * as React from 'react';
import { ScrollText, AlertTriangle, Trophy, Flag, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import type { SimulationEvent, SimulationEventType } from '@endzone/shared/types/simulation';

interface PlayByPlayCommentaryProps {
  plays: SimulationEvent[];
  maxPlays?: number;
  className?: string;
  homeTeamName?: string;
  awayTeamName?: string;
}

export function PlayByPlayCommentary({
  plays,
  maxPlays = 50,
  className,
  homeTeamName,
  awayTeamName,
}: PlayByPlayCommentaryProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollRef.current && plays.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [plays]);

  const recentPlays = plays.slice(-maxPlays);

  return (
    <Card className={cn('h-full flex flex-col overflow-hidden', className)} data-testid="play-by-play">
      <CardHeader className="pb-2 border-b border-white/10 flex-shrink-0">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <ScrollText className="h-5 w-5 text-primary" />
          Play-by-Play
        </CardTitle>
      </CardHeader>
      <CardContent
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-2 min-h-0"
      >
        {recentPlays.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <ScrollText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No plays yet</p>
            <p className="text-xs">Start the game to see play-by-play updates</p>
          </div>
        ) : (
          recentPlays.map((play, index) => (
            <PlayEvent
              key={`${play.timestamp}-${index}`}
              event={play}
              homeTeamName={homeTeamName}
              awayTeamName={awayTeamName}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}

interface PlayEventProps {
  event: SimulationEvent;
  homeTeamName?: string;
  awayTeamName?: string;
}

function PlayEvent({ event, homeTeamName }: PlayEventProps) {
  const { eventType, quarter, time, description, details } = event;

  // Extract team visual information from play outcome
  const outcome = details?.outcome as any;
  const teamColor = outcome?.offenseTeamPrimaryColor;
  const teamAbbr = outcome?.offenseTeamAbbreviation;

  const getEventStyle = (type: SimulationEventType) => {
    switch (type) {
      case 'scoring':
        return {
          icon: Trophy,
          bg: 'bg-green-500/20',
          border: 'border-green-500/50',
          iconColor: 'text-green-500',
        };
      case 'turnover':
        return {
          icon: AlertTriangle,
          bg: 'bg-red-500/20',
          border: 'border-red-500/50',
          iconColor: 'text-red-500',
        };
      case 'penalty':
        return {
          icon: Flag,
          bg: 'bg-yellow-500/20',
          border: 'border-yellow-500/50',
          iconColor: 'text-yellow-500',
        };
      case 'quarter_start':
      case 'quarter_end':
      case 'halftime':
      case 'two_minute_warning':
        return {
          icon: Clock,
          bg: 'bg-blue-500/20',
          border: 'border-blue-500/50',
          iconColor: 'text-blue-500',
        };
      default:
        return {
          icon: ScrollText,
          bg: 'bg-white/5',
          border: 'border-white/10',
          iconColor: 'text-muted-foreground',
        };
    }
  };

  const style = getEventStyle(eventType);
  const Icon = style.icon;

  const yardsGained = (details?.yardsGained as number) ?? 0;
  const yardsClass =
    yardsGained > 10
      ? 'text-green-400'
      : yardsGained > 0
      ? 'text-green-300'
      : yardsGained < 0
      ? 'text-red-400'
      : 'text-muted-foreground';

  const isFirstDown = description.includes('FIRST DOWN');
  const isTouchdown = description.includes('TOUCHDOWN');
  const isTurnover = eventType === 'turnover' || description.toLowerCase().includes('interception') || description.toLowerCase().includes('fumble');

  // Helper function to get contrasting text color
  const getTextColor = (bgColor: string | undefined) => {
    if (!bgColor) return 'text-white';
    // Remove # if present
    const hex = bgColor.replace('#', '');
    // Convert to RGB
    const r = Number.parseInt(hex.substring(0, 2), 16);
    const g = Number.parseInt(hex.substring(2, 4), 16);
    const b = Number.parseInt(hex.substring(4, 6), 16);
    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? 'text-black' : 'text-white';
  };

  const textColorClass = getTextColor(teamColor);

  return (
    <div
      className={cn(
        'rounded-lg border transition-all overflow-hidden',
        style.bg,
        style.border,
        isTouchdown && 'ring-2 ring-green-500 ring-offset-2 ring-offset-black',
        isTurnover && 'ring-2 ring-red-500 ring-offset-2 ring-offset-black'
      )}
      style={{
        background: teamColor
          ? `linear-gradient(to right, ${teamColor}15 0%, transparent 100%)`
          : undefined,
      }}
      data-team-color={teamColor}
    >
      <div className="flex items-start gap-0">
        {/* Team color accent bar */}
        {teamColor && (
          <div
            className="w-1 shrink-0"
            style={{
              backgroundColor: teamColor,
              minHeight: '100%',
            }}
          />
        )}

        <div className="flex items-start gap-3 p-3 flex-1">
          {/* Team abbreviation badge */}
          {teamAbbr && (
            <div
              className={cn('shrink-0 px-2 py-1 rounded text-xs font-bold', textColorClass)}
              style={{
                backgroundColor: teamColor || '#666',
              }}
            >
              {teamAbbr}
            </div>
          )}

          <div className={cn('shrink-0 mt-0.5', style.iconColor)}>
            <Icon className="h-4 w-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <span className="font-medium text-primary">Q{quarter}</span>
              <span>{time}</span>
              {(details?.down as number) && (
                <span className="text-white/70">
                  {details.down as number}{getOrdinalSuffix(details.down as number)} & {details.distance as number}
                  {getOrdinalSuffix(details.distance as number)}
                  {typeof details?.fieldPosition === 'string' && (
                    <span className="ml-1">
                      at <FieldPositionDisplay fieldPosition={details.fieldPosition} homeTeamName={homeTeamName} />
                    </span>
                  )}
                </span>
              )}
            </div>

            <p className="text-sm text-white break-words">
              {description}
            </p>

            <div className="flex flex-wrap gap-1 mt-2">
              {yardsGained !== 0 && (
                <span className={cn('text-xs px-2 py-0.5 rounded-full bg-black/30', yardsClass)}>
                  {yardsGained > 0 ? '+' : ''}{yardsGained} yds
                </span>
              )}
              {isFirstDown && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/30 text-green-400">
                  1st Down
                </span>
              )}
              {isTouchdown && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/30 text-green-400 font-bold">
                  TD!
                </span>
              )}
              {isTurnover && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/30 text-red-400">
                  Turnover
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getOrdinalSuffix(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}

interface FieldPositionDisplayProps {
  fieldPosition: string;
  homeTeamName?: string;
}

function FieldPositionDisplay({ fieldPosition, homeTeamName }: FieldPositionDisplayProps) {
  const parts = fieldPosition.split(' ');
  if (parts.length !== 2) {
    return <>{fieldPosition}</>;
  }

  const [teamAbbr, yardline] = parts;
  const yardlineNum = Number.parseInt(yardline, 10);

  if (Number.isNaN(yardlineNum)) {
    return <>{fieldPosition}</>;
  }

  const abbrMap: Record<string, string> = {
    'bal': 'Ravens', 'cle': 'Browns', 'cin': 'Bengals', 'den': 'Broncos',
    'hou': 'Texans', 'ind': 'Colts', 'jax': 'Jaguars', 'kc': 'Chiefs',
    'lv': 'Raiders', 'lac': 'Chargers', 'miami': 'Dolphins', 'ne': 'Patriots',
    'nyj': 'Jets', 'pit': 'Steelers', 'ten': 'Titans', 'buf': 'Bills',
    'chi': 'Bears', 'det': 'Lions', 'gb': 'Packers', 'min': 'Vikings',
    'no': 'Saints', 'tb': 'Buccaneers', 'ari': 'Cardinals', 'lar': 'Rams',
    'sf': '49ers', 'sea': 'Seahawks', 'dal': 'Cowboys', 'nyg': 'Giants',
    'phi': 'Eagles', 'wsh': 'Commanders',
  };

  let teamName: string;

  if (teamAbbr === 'own') {
    teamName = homeTeamName || 'OWN';
  } else if (teamAbbr === 'opp') {
    teamName = 'OPP';
  } else {
    teamName = abbrMap[teamAbbr.toLowerCase()] || teamAbbr.toUpperCase();
  }

  return (
    <span className="text-blue-300">
      at {teamName} {yardlineNum}
    </span>
  );
}

export default PlayByPlayCommentary;
