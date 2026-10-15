/**
 * Field Visualization Component
 *
 * Renders a visual representation of a football field with
 * yard lines, team positions, and current ball location.
 */

import * as React from 'react';

import { HighlightReplay } from './highlightReplay/highlightReplay';

import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';
import { attacksRight, visualYardLine } from '@game/lib/gamePlay/fieldOrientation';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

interface FieldVisualizationProps {
  /** Current line of scrimmage (0-100) */
  lineOfScrimmage: number;
  /** First down marker position (0-100) */
  firstDownMarker: number;
  /** Home team info */
  homeTeam: TeamInfo | null;
  /** Away team info */
  awayTeam: TeamInfo | null;
  /** Whether home team has possession */
  isHomePossession: boolean;
  /** Current down */
  down: number;
  /** Distance to first down */
  distance: number;
  /** Current quarter */
  quarter: number;
  /** The last play's highlights, replayed over the field */
  highlights?: FieldHighlight[];
  /** Optional className */
  className?: string;
}

// The lighter of the field's two greens (green-700)
const FIELD_GREEN = '#15803d';

export function FieldVisualization({
  lineOfScrimmage,
  firstDownMarker,
  homeTeam,
  awayTeam,
  isHomePossession,
  down,
  distance,
  quarter: _quarter, // Reserved for future use (quarter indicator)
  highlights = [],
  className,
}: FieldVisualizationProps) {
  const teamText = useTeamTextColor();
  // Field visualization logic (NFL Rules):
  // - Teams switch sides every quarter (Q1→Q2, Q2→Q3, Q3→Q4)
  // - Q1, Q3 (odd quarters): Home on left defending left endzone, Away on right defending right endzone
  // - Q2, Q4 (even quarters): Teams switch - Away on left, Home on right
  // - lineOfScrimmage: 0 = at own endzone, 100 = at opponent's endzone (always relative to possessing team)

  const isOddQuarter = _quarter % 2 === 1; // Q1, Q3
  const leftEndzoneTeam: 'home' | 'away' = isOddQuarter ? 'home' : 'away';
  const rightEndzoneTeam: 'home' | 'away' = isOddQuarter ? 'away' : 'home';
  const isAttackingRight = attacksRight(isHomePossession, _quarter);
  const visualBallPosition = visualYardLine(lineOfScrimmage, isHomePossession, _quarter);
  const visualFirstDownPosition = visualYardLine(firstDownMarker, isHomePossession, _quarter);

  const ballPosition = visualBallPosition;
  const firstDownPosition = Math.min(100, Math.max(0, visualFirstDownPosition));

  // Team colors
  const homeColor = homeTeam?.primaryColor ?? '#1a1a2e';
  const awayColor = awayTeam?.primaryColor ?? '#0f3460';
  const offenseColor = isHomePossession ? homeColor : awayColor;

  // Get team info for left and right endzones
  const leftEndzoneColor = leftEndzoneTeam === 'home' ? homeColor : awayColor;
  const leftEndzoneAbbr =
    leftEndzoneTeam === 'home' ? homeTeam?.abbreviation : awayTeam?.abbreviation;
  const rightEndzoneColor = rightEndzoneTeam === 'home' ? homeColor : awayColor;
  const rightEndzoneAbbr =
    rightEndzoneTeam === 'home' ? homeTeam?.abbreviation : awayTeam?.abbreviation;

  return (
    <div
      className={cn('relative w-full rounded-lg overflow-hidden border border-white/10', className)}
      data-testid="field-visualization"
    >
      {/* Field Container */}
      <div className="relative h-48 sm:h-56 md:h-64 lg:h-72 bg-gradient-to-r from-green-800 via-green-700 to-green-800">
        {/* End Zones - Switch sides each quarter */}
        {/* Left endzone */}
        <div
          className="absolute left-0 top-0 bottom-0 w-[10%] flex items-center justify-center transition-colors duration-500"
          style={{ backgroundColor: leftEndzoneColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-[-90deg] whitespace-nowrap opacity-80">
            {leftEndzoneAbbr ?? 'TEAM'}
          </span>
        </div>
        {/* Right endzone */}
        <div
          className="absolute right-0 top-0 bottom-0 w-[10%] flex items-center justify-center transition-colors duration-500"
          style={{ backgroundColor: rightEndzoneColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-90 whitespace-nowrap opacity-80">
            {rightEndzoneAbbr ?? 'TEAM'}
          </span>
        </div>

        {/* Playing Field */}
        <div className="absolute left-[10%] right-[10%] top-0 bottom-0">
          {/* Yard Lines */}
          {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((yard) => (
            <React.Fragment key={yard}>
              {/* Yard line */}
              <div
                className="absolute top-0 bottom-0 w-px bg-white/50"
                style={{ left: `${(yard / 100) * 100}%` }}
              />
              {/* Yard number */}
              <div
                className="absolute top-2 text-white/60 text-xs font-bold transform -translate-x-1/2"
                style={{ left: `${(yard / 100) * 100}%` }}
              >
                {yard <= 50 ? yard : 100 - yard}
              </div>
              <div
                className="absolute bottom-2 text-white/60 text-xs font-bold transform -translate-x-1/2"
                style={{ left: `${(yard / 100) * 100}%` }}
              >
                {yard <= 50 ? yard : 100 - yard}
              </div>
            </React.Fragment>
          ))}

          {/* Hash marks (simplified) */}
          {Array.from({ length: 21 }).map((_, i) => (
            <div
              key={`hash-${i * 5}`}
              className="absolute top-1/2 w-2 h-px bg-white/30 transform -translate-y-1/2"
              style={{ left: `${((i * 5) / 100) * 100}%` }}
            />
          ))}

          {/* Line of Scrimmage */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-blue-500 z-10 transition-all duration-500"
            style={{ left: `${(ballPosition / 100) * 100}%` }}
          >
            <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 px-1 py-0.5 bg-blue-500 text-white text-[10px] font-bold rounded whitespace-nowrap">
              LOS
            </div>
          </div>

          {/* First Down Marker */}
          {(isAttackingRight
            ? firstDownPosition > ballPosition
            : firstDownPosition < ballPosition) && (
            <div
              className="absolute top-0 bottom-0 w-1 bg-yellow-500 z-10 transition-all duration-500"
              style={{ left: `${(firstDownPosition / 100) * 100}%` }}
            >
              <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 px-1 py-0.5 bg-yellow-500 text-black text-[10px] font-bold rounded whitespace-nowrap">
                1st
              </div>
            </div>
          )}

          {/* Ball Position Indicator */}
          <div
            className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 z-20 transition-all duration-500"
            style={{ left: `${(ballPosition / 100) * 100}%` }}
          >
            <div className="relative">
              {/* Football icon */}
              <div className="w-6 h-4 bg-amber-700 rounded-full border-2 border-amber-600 shadow-lg flex items-center justify-center">
                <div className="w-3 h-px bg-white" />
              </div>
              {/* Team indicator */}
              <div
                className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white shadow-md animate-pulse"
                style={{
                  backgroundColor: offenseColor,
                }}
              />
            </div>
          </div>

          <HighlightReplay highlights={highlights} homeTeam={homeTeam} awayTeam={awayTeam} />

          {/* Direction Arrow - Points in attack direction */}
          <div
            className="absolute top-1/2 transform -translate-y-1/2 z-15 transition-all duration-500 animate-bounce"
            style={{
              left: `${(ballPosition / 100) * 100}%`,
              transform: `translateX(${isAttackingRight ? '25px' : '-35px'}) translateY(-50%)`,
            }}
          >
            <div
              className="text-white/80 text-2xl font-bold drop-shadow-lg"
              style={{ color: teamText(offenseColor, FIELD_GREEN) }}
            >
              {isAttackingRight ? '→' : '←'}
            </div>
          </div>
        </div>
      </div>

      {/* Down & Distance Banner */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/80 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Possession Indicator */}
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{
                backgroundColor: offenseColor,
              }}
            />
            <span className="text-white text-sm font-medium">
              {isHomePossession ? homeTeam?.abbreviation : awayTeam?.abbreviation}
            </span>
          </div>

          {/* Down & Distance */}
          <div className="text-white font-bold text-sm sm:text-base">
            <span className="text-primary">{down}</span>
            <span className="text-muted-foreground">{getOrdinalSuffix(down)}</span>
            <span className="mx-1">&</span>
            <span className="text-accent">{distance}</span>
          </div>
        </div>

        {/* Field Position - Show from perspective of possessing team */}
        <div className="text-white text-sm">
          <span className="text-muted-foreground">Ball at </span>
          <span className="font-bold">{fieldPositionLabel(lineOfScrimmage)}</span>
          <span className="text-muted-foreground text-xs ml-1">
            ({Math.round(100 - lineOfScrimmage)} yards to end zone)
          </span>
        </div>
      </div>
    </div>
  );
}

function getOrdinalSuffix(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return (suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0]) as string;
}

export default FieldVisualization;
