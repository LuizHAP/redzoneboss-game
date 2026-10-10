/**
 * Play-By-Play Commentary Component
 *
 * Renders a scrollable list of play events with
 * color-coded results and detailed descriptions.
 */

import type {
  SimulationEvent,
  SimulationEventType,
  PlayOutcome,
} from '@endzone/shared/types/simulation';
import { ScrollText, AlertTriangle, Trophy, Flag, Clock, Filter } from 'lucide-react';
import * as React from 'react';

import { Card, CardHeader, CardTitle, CardContent } from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';

type TeamFilter = 'all' | 'home' | 'away';

interface PlayByPlayCommentaryProps {
  plays: SimulationEvent[];
  maxPlays?: number;
  className?: string;
  homeTeamName?: string;
  awayTeamName?: string;
  homeTeamId?: string;
  awayTeamId?: string;
}

export function PlayByPlayCommentary({
  plays,
  maxPlays = 50,
  className,
  homeTeamName,
  awayTeamName,
  homeTeamId,
  awayTeamId,
}: PlayByPlayCommentaryProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [teamFilter, setTeamFilter] = React.useState<TeamFilter>('all');

  React.useEffect(() => {
    if (scrollRef.current && plays.length > 0) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [plays]);

  const filteredPlays = React.useMemo(() => {
    const recentPlays = plays.slice(-maxPlays);

    if (teamFilter === 'all') {
      return recentPlays;
    }

    return recentPlays.filter((play) => {
      const outcome = play.details?.outcome as PlayOutcome | undefined;
      if (!outcome?.offenseTeamId) return false;

      if (teamFilter === 'home') {
        return outcome.offenseTeamId === homeTeamId;
      }

      if (teamFilter === 'away') {
        return outcome.offenseTeamId === awayTeamId;
      }

      return true;
    });
  }, [plays, maxPlays, teamFilter, homeTeamId, awayTeamId]);

  const getFilterLabel = () => {
    if (teamFilter === 'home') return homeTeamName || 'Home';
    if (teamFilter === 'away') return awayTeamName || 'Away';
    return 'All Teams';
  };

  return (
    <Card
      className={cn('h-full flex flex-col overflow-hidden', className)}
      data-testid="play-by-play"
    >
      <CardHeader className="pb-2 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <ScrollText className="h-5 w-5 text-primary" />
            Play-by-Play
          </CardTitle>

          {(homeTeamId || awayTeamId) && (
            <div className="flex items-center gap-1">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value as TeamFilter)}
                className="bg-transparent text-sm font-medium text-foreground border border-white/10 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
              >
                <option value="all">All Teams</option>
                {homeTeamId && <option value="home">{homeTeamName || 'Home'}</option>}
                {awayTeamId && <option value="away">{awayTeamName || 'Away'}</option>}
              </select>
            </div>
          )}
        </div>
        {teamFilter !== 'all' && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-muted-foreground">
              Showing: <span className="font-medium text-foreground">{getFilterLabel()}</span>
              <span className="mx-1">•</span>
              {filteredPlays.length} of {plays.slice(-maxPlays).length} plays
            </span>
          </div>
        )}
      </CardHeader>
      <CardContent ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2 min-h-0">
        {filteredPlays.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Filter className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No plays match the filter</p>
            <p className="text-xs">Try selecting a different team filter</p>
          </div>
        ) : (
          filteredPlays.map((play, index) => {
            const prevPlay = index > 0 ? filteredPlays[index - 1] : null;
            const prevOffenseTeamId = (prevPlay?.details?.outcome as PlayOutcome | undefined)
              ?.offenseTeamId;
            const currentOffenseTeamId = (play.details?.outcome as PlayOutcome | undefined)
              ?.offenseTeamId;
            const possessionChanged =
              prevOffenseTeamId &&
              currentOffenseTeamId &&
              prevOffenseTeamId !== currentOffenseTeamId;

            return (
              <React.Fragment key={`${play.timestamp}-${index}`}>
                {possessionChanged && (
                  <div className="flex items-center justify-center py-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="h-px flex-1 bg-white/10" />
                      <span className="px-2 py-1 bg-white/5 rounded border border-white/10">
                        Possession Change
                      </span>
                      <div className="h-px flex-1 bg-white/10" />
                    </div>
                  </div>
                )}
                <PlayEvent
                  event={play}
                  {...(homeTeamName != null ? { homeTeamName } : {})}
                  {...(awayTeamName != null ? { awayTeamName } : {})}
                />
              </React.Fragment>
            );
          })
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

const TEAM_ID_TO_INFO: Record<string, { abbreviation: string; name: string }> = {
  bal: { abbreviation: 'BAL', name: 'Ravens' },
  cle: { abbreviation: 'CLE', name: 'Browns' },
  cin: { abbreviation: 'CIN', name: 'Bengals' },
  den: { abbreviation: 'DEN', name: 'Broncos' },
  hou: { abbreviation: 'HOU', name: 'Texans' },
  ind: { abbreviation: 'IND', name: 'Colts' },
  jax: { abbreviation: 'JAX', name: 'Jaguars' },
  kc: { abbreviation: 'KC', name: 'Chiefs' },
  lv: { abbreviation: 'LV', name: 'Raiders' },
  lac: { abbreviation: 'LAC', name: 'Chargers' },
  mia: { abbreviation: 'MIA', name: 'Dolphins' },
  ne: { abbreviation: 'NE', name: 'Patriots' },
  nyj: { abbreviation: 'NYJ', name: 'Jets' },
  pit: { abbreviation: 'PIT', name: 'Steelers' },
  ten: { abbreviation: 'TEN', name: 'Titans' },
  buf: { abbreviation: 'BUF', name: 'Bills' },
  chi: { abbreviation: 'CHI', name: 'Bears' },
  det: { abbreviation: 'DET', name: 'Lions' },
  gb: { abbreviation: 'GB', name: 'Packers' },
  min: { abbreviation: 'MIN', name: 'Vikings' },
  no: { abbreviation: 'NO', name: 'Saints' },
  tb: { abbreviation: 'TB', name: 'Buccaneers' },
  ari: { abbreviation: 'ARI', name: 'Cardinals' },
  lar: { abbreviation: 'LAR', name: 'Rams' },
  sf: { abbreviation: 'SF', name: '49ers' },
  sea: { abbreviation: 'SEA', name: 'Seahawks' },
  dal: { abbreviation: 'DAL', name: 'Cowboys' },
  nyg: { abbreviation: 'NYG', name: 'Giants' },
  phi: { abbreviation: 'PHI', name: 'Eagles' },
  was: { abbreviation: 'WAS', name: 'Commanders' },
  atl: { abbreviation: 'ATL', name: 'Falcons' },
  car: { abbreviation: 'CAR', name: 'Panthers' },
};

function replaceTeamIdentifiers(
  text: string,
  homeTeamName?: string,
  awayTeamName?: string
): string {
  let result = text;

  result = result.replace(/team-min\b/gi, awayTeamName || 'Vikings');
  result = result.replace(/team-gb\b/gi, homeTeamName || 'Packers');

  result = result.replace(/\bteam-(\w+)\b/g, (_, teamKey) => {
    const teamInfo = TEAM_ID_TO_INFO[teamKey.toLowerCase()];
    if (teamInfo) {
      return teamInfo.name;
    }
    return `team-${teamKey}`;
  });

  result = result.replace(/\b(opp|own)\s+(\d+)/g, (_, position, yards) => {
    return `${position === 'opp' ? 'Opponent' : 'Own'} ${yards}`;
  });

  return result;
}

function getTextColor(hexColor?: string): string {
  if (!hexColor) return '#ffffff';
  const color = hexColor.replace('#', '');
  const r = Number.parseInt(color.substring(0, 2), 16);
  const g = Number.parseInt(color.substring(2, 4), 16);
  const b = Number.parseInt(color.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

function PlayEvent({ event, homeTeamName, awayTeamName }: PlayEventProps) {
  const { eventType, quarter, time, description, details } = event;

  const outcome = details?.outcome as PlayOutcome | undefined;
  const teamColor = outcome?.offenseTeamPrimaryColor;
  const teamAbbr = outcome?.offenseTeamAbbreviation;

  const processedDescription = replaceTeamIdentifiers(description, homeTeamName, awayTeamName);

  const yardsGained = outcome?.yardsGained ?? 0;
  const playType = details?.playType as string | undefined;
  // Punts never count as first down (always change possession)
  const isFirstDown =
    !playType?.includes('punt') && (outcome?.isFirstDown ?? description.includes('FIRST DOWN'));
  // Check if specifically a touchdown (not just any scoring play like field goals)
  // A miss reads "NO GOOD", so the result decides
  const isFieldGoal =
    playType === 'field_goal' &&
    (details?.result === 'field_goal' || details?.result === 'field_goal_good');
  const isTouchdown =
    outcome?.result === 'touchdown' ||
    description.includes('TOUCHDOWN') ||
    (outcome?.isScoring && !isFieldGoal);
  const isTurnover = outcome?.isTurnover ?? description.includes('turnover');

  const yardsClass =
    yardsGained > 0 ? 'text-green-400' : yardsGained < 0 ? 'text-red-400' : 'text-white/70';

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
          iconColor: 'text-white/70',
        };
    }
  };

  const style = getEventStyle(eventType);
  const Icon = style.icon;

  return (
    <div className={cn('rounded-lg border p-3', style.bg, style.border)}>
      <div className="flex gap-3">
        {teamAbbr && (
          <div
            className={cn('shrink-0 px-2 py-1 rounded text-xs font-bold', teamColor ? '' : '')}
            style={{
              backgroundColor: teamColor || '#666',
              color: getTextColor(teamColor),
            }}
          >
            {teamAbbr}
          </div>
        )}

        <div className={cn('shrink-0 mt-0.5', style.iconColor)}>
          <Icon className="h-4 w-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1 flex-wrap">
            <span className="font-medium text-primary">Q{quarter}</span>
            <span>{time}</span>
            {(details?.down as number) && (
              <span className="text-white/70 flex items-center gap-1">
                {details.down as number}
                {getOrdinalSuffix(details.down as number)} & {details.distance as number}
                {outcome?.offenseTeamAbbreviation && (
                  <span
                    className={cn('px-1.5 py-0.5 rounded text-xs font-bold ml-1')}
                    style={{
                      backgroundColor: teamColor || '#666',
                      color: getTextColor(teamColor),
                    }}
                  >
                    {outcome.offenseTeamAbbreviation}
                  </span>
                )}
                {typeof details?.fieldPosition === 'string' && (
                  <span className="ml-1">
                    at{' '}
                    <FieldPositionDisplay
                      fieldPosition={details.fieldPosition}
                      {...(homeTeamName != null ? { homeTeamName } : {})}
                    />
                  </span>
                )}
              </span>
            )}
          </div>

          <p className="text-sm text-white break-words">{processedDescription}</p>

          <div className="flex flex-wrap gap-1 mt-2">
            {yardsGained !== 0 && (
              <span className={cn('text-xs px-2 py-0.5 rounded-full bg-black/30', yardsClass)}>
                {yardsGained > 0 ? '+' : ''}
                {yardsGained} yds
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
            {isFieldGoal && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/30 text-yellow-400 font-bold">
                FG!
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
  );
}

function getOrdinalSuffix(n: number): string {
  const suffixes: string[] = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0] ?? 'th';
}

interface FieldPositionDisplayProps {
  fieldPosition: string;
  homeTeamName?: string;
}

function FieldPositionDisplay({ fieldPosition, homeTeamName }: FieldPositionDisplayProps) {
  const match = fieldPosition.match(/^(.+?) (\d+)$/);
  if (!match) return <span>{fieldPosition}</span>;

  const [, position, yards] = match;

  if (position === 'Own' || position === 'Opponent') {
    const actualTeam = position === 'Own' ? homeTeamName : undefined;
    return (
      <span className="text-white/90">
        {actualTeam || position} {yards}
      </span>
    );
  }

  return (
    <span className="text-white/90">
      {position} {yards}
    </span>
  );
}
