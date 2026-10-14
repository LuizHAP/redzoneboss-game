/**
 * Score Display Component
 *
 * Renders a broadcast-style scoreboard showing team scores,
 * game clock, quarter, timeouts, and possession indicator.
 */

import type { GameClock, GameScore } from '@endzone/shared/types/simulation';

import type { TeamInfo } from '@game/lib/gamePlay/types';
import { scoreByQuarterAddsUp } from '@game/lib/scoreByQuarterAddsUp';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

interface ScoreDisplayProps {
  /** Home team info */
  homeTeam: TeamInfo | null;
  /** Away team info */
  awayTeam: TeamInfo | null;
  /** Current score */
  score: GameScore | null;
  /** Game clock */
  clock: GameClock | null;
  /** Home team timeouts remaining */
  homeTimeouts: number;
  /** Away team timeouts remaining */
  awayTimeouts: number;
  /** Whether home team has possession */
  isHomePossession: boolean;
  /** Whether the game loop is currently paused (manual pause or awaiting a decision) */
  isPaused?: boolean;
  /** Optional className */
  className?: string;
}

export function ScoreDisplay({
  homeTeam,
  awayTeam,
  score,
  clock,
  homeTimeouts,
  awayTimeouts,
  isHomePossession,
  isPaused = false,
  className,
}: ScoreDisplayProps) {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQuarterLabel = (quarter: number): string => {
    if (quarter <= 4) return `Q${quarter}`;
    return 'OT';
  };

  return (
    <div
      className={cn(
        'rounded-lg overflow-hidden border border-white/10 bg-black/60 backdrop-blur-sm',
        className
      )}
      data-testid="score-display"
    >
      {/* Main Scoreboard */}
      <div className="flex items-stretch">
        {/* Away Team */}
        <TeamScoreCard
          team={awayTeam}
          score={score?.away ?? 0}
          hasPossession={!isHomePossession}
          timeouts={awayTimeouts}
          isHome={false}
        />

        {/* Center Clock */}
        <div className="flex flex-col items-center justify-center px-4 sm:px-8 py-4 bg-gradient-to-b from-zinc-900 to-black min-w-[120px]">
          {/* Quarter */}
          <div className="text-xs sm:text-sm font-bold text-primary mb-1">
            {clock ? getQuarterLabel(clock.quarter) : 'Q1'}
          </div>

          {/* Time */}
          <div className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-white tabular-nums">
            {clock ? formatTime(clock.timeRemaining) : '15:00'}
          </div>

          {/* Running Indicator */}
          <div className="mt-2 flex items-center gap-1">
            <div
              className={cn(
                'w-2 h-2 rounded-full',
                clock?.isRunning && !isPaused ? 'bg-green-500 animate-pulse' : 'bg-red-500'
              )}
            />
            <span className="text-[10px] text-muted-foreground">
              {clock?.isRunning && !isPaused ? 'RUNNING' : 'STOPPED'}
            </span>
          </div>
        </div>

        {/* Home Team */}
        <TeamScoreCard
          team={homeTeam}
          score={score?.home ?? 0}
          hasPossession={isHomePossession}
          timeouts={homeTimeouts}
          isHome={true}
        />
      </div>

      {/* Score By Quarter */}
      {score && scoreByQuarterAddsUp(score) && (
        <div className="bg-black/40 px-4 py-2 border-t border-white/10">
          <div className="flex items-center justify-center gap-2 text-xs">
            <span className="text-muted-foreground w-16 text-right">
              {awayTeam?.abbreviation ?? 'AWAY'}
            </span>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((q) => (
                <div key={q} className="text-center">
                  <div className="text-muted-foreground text-[10px]">Q{q + 1}</div>
                  <div className="font-bold text-white">{score.awayByQuarter[q]}</div>
                </div>
              ))}
              {score.awayByQuarter[4] > 0 && (
                <div className="text-center">
                  <div className="text-muted-foreground text-[10px]">OT</div>
                  <div className="font-bold text-white">{score.awayByQuarter[4]}</div>
                </div>
              )}
            </div>
            <div className="w-8 text-center font-bold text-primary">{score.away}</div>
          </div>
          <div className="flex items-center justify-center gap-2 text-xs mt-1">
            <span className="text-muted-foreground w-16 text-right">
              {homeTeam?.abbreviation ?? 'HOME'}
            </span>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((q) => (
                <div key={q} className="text-center">
                  <div className="text-muted-foreground text-[10px]">Q{q + 1}</div>
                  <div className="font-bold text-white">{score.homeByQuarter[q]}</div>
                </div>
              ))}
              {score.homeByQuarter[4] > 0 && (
                <div className="text-center">
                  <div className="text-muted-foreground text-[10px]">OT</div>
                  <div className="font-bold text-white">{score.homeByQuarter[4]}</div>
                </div>
              )}
            </div>
            <div className="w-8 text-center font-bold text-accent">{score.home}</div>
          </div>
        </div>
      )}
    </div>
  );
}

interface TeamScoreCardProps {
  team: TeamInfo | null;
  score: number;
  hasPossession: boolean;
  timeouts: number;
  isHome: boolean;
}

// bg-black/60 over the live broadcast's black page, which stays black in the light theme too
const SCOREBOARD_SURFACE = '#0a0a0a';

function TeamScoreCard({ team, score, hasPossession, timeouts, isHome }: TeamScoreCardProps) {
  const teamText = useTeamTextColor();
  const teamColor = team?.primaryColor ?? (isHome ? '#00d9ff' : '#00ff88');

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-4 relative"
      style={{
        background: `linear-gradient(${isHome ? '135deg' : '225deg'}, ${teamColor}15 0%, transparent 100%)`,
      }}
    >
      {/* Possession Indicator */}
      {hasPossession && (
        <>
          <div
            className="absolute top-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent animate-pulse"
            style={{ borderTopColor: teamColor }}
          />
          <div
            className="absolute top-0 left-0 right-0 h-1 animate-pulse"
            style={{ backgroundColor: teamColor, opacity: 0.6 }}
          />
        </>
      )}

      {/* Team Logo/Abbr */}
      <div
        className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg text-sm sm:text-lg font-bold mb-2"
        style={{
          backgroundColor: `${teamColor}30`,
          color: teamText(teamColor, SCOREBOARD_SURFACE, 0.19),
        }}
      >
        {team?.logoUrl ? (
          <img
            src={team.logoUrl}
            alt={team.name}
            className="h-8 w-8 sm:h-10 sm:w-10 object-contain"
          />
        ) : (
          (team?.abbreviation ?? (isHome ? 'HM' : 'AW'))
        )}
      </div>

      {/* Team Name */}
      <div className="text-xs sm:text-sm font-medium text-white text-center mb-1">
        {team ? `${team.city}` : isHome ? 'Home' : 'Away'}
      </div>
      <div className="text-[10px] sm:text-xs text-muted-foreground text-center mb-2">
        {team?.name ?? 'Team'}
      </div>
      {team?.standings && (
        <div className="text-[10px] text-muted-foreground text-center mb-2">
          <span className="font-medium text-white">{team.standings.wins}</span>-
          <span className="font-medium text-white">{team.standings.losses}</span>
          {team.standings.ties > 0 && (
            <span className="font-medium text-white">-{team.standings.ties}</span>
          )}
        </div>
      )}

      {/* Score */}
      <div
        className="text-4xl sm:text-5xl md:text-6xl font-bold tabular-nums"
        style={{ color: teamText(teamColor, SCOREBOARD_SURFACE) }}
      >
        {score}
      </div>

      {/* Timeouts */}
      <div className="flex gap-1 mt-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn('w-2 h-2 rounded-full', i < timeouts ? 'bg-yellow-500' : 'bg-gray-600')}
          />
        ))}
      </div>
      <span className="text-[10px] text-muted-foreground mt-1">TIMEOUTS</span>
    </div>
  );
}

export default ScoreDisplay;
