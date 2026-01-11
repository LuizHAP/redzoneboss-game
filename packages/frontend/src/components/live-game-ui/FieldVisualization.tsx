/**
 * Field Visualization Component
 *
 * Renders a visual representation of a football field with
 * yard lines, team positions, and current ball location.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { TeamInfo } from '@/lib/gamePlay';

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
  /** Optional className */
  className?: string;
}

export function FieldVisualization({
  lineOfScrimmage,
  firstDownMarker,
  homeTeam,
  awayTeam,
  isHomePossession,
  down,
  distance,
  quarter,
  className,
}: FieldVisualizationProps) {
  // Field visualization logic:
  // - Endzones are FIXED: HOME always on left, AWAY always on right
  // - Attack direction changes each quarter (teams switch sides)
  // - Q1, Q3 (odd): Home attacks right →, Away attacks left ←
  // - Q2, Q4 (even): Home attacks left ←, Away attacks right →

  // Teams switch sides on even quarters
  const isFieldReversed = quarter % 2 === 0;

  // Calculate ball position on visual field
  // lineOfScrimmage 0-100 = distance from own endzone to opponent's endzone
  // Need to flip if attacking opposite direction
  let visualBallPosition: number;
  let visualFirstDownPosition: number;

  if (isHomePossession) {
    // Home team has the ball
    if (isFieldReversed) {
      // Q2, Q4: Home attacks left (toward own endzone on left)
      visualBallPosition = 100 - lineOfScrimmage;
      visualFirstDownPosition = 100 - firstDownMarker;
    } else {
      // Q1, Q3: Home attacks right (toward away endzone on right)
      visualBallPosition = lineOfScrimmage;
      visualFirstDownPosition = firstDownMarker;
    }
  } else {
    // Away team has the ball
    if (isFieldReversed) {
      // Q2, Q4: Away attacks right (toward own endzone on right)
      visualBallPosition = lineOfScrimmage;
      visualFirstDownPosition = firstDownMarker;
    } else {
      // Q1, Q3: Away attacks left (toward home endzone on left)
      visualBallPosition = 100 - lineOfScrimmage;
      visualFirstDownPosition = 100 - firstDownMarker;
    }
  }

  const ballPosition = visualBallPosition;
  const firstDownPosition = Math.min(100, visualFirstDownPosition);

  // Fixed team colors
  const homeColor = homeTeam?.primaryColor ?? '#1a1a2e';
  const awayColor = awayTeam?.primaryColor ?? '#0f3460';

  // Determine attack direction for the team with possession
  const isAttackingRight = (isHomePossession && !isFieldReversed) || (!isHomePossession && isFieldReversed);
  const offenseColor = isHomePossession ? homeColor : awayColor;

  return (
    <div
      className={cn(
        'relative w-full rounded-lg overflow-hidden border border-white/10',
        className
      )}
      data-testid="field-visualization"
    >
      {/* Field Container */}
      <div className="relative h-48 sm:h-56 md:h-64 lg:h-72 bg-gradient-to-r from-green-800 via-green-700 to-green-800">
        {/* End Zones - FIXED positions */}
        {/* Left endzone = HOME team always */}
        <div
          className="absolute left-0 top-0 bottom-0 w-[10%] flex items-center justify-center"
          style={{ backgroundColor: homeColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-[-90deg] whitespace-nowrap opacity-80">
            {homeTeam?.abbreviation ?? 'HOME'}
          </span>
        </div>
        {/* Right endzone = AWAY team always */}
        <div
          className="absolute right-0 top-0 bottom-0 w-[10%] flex items-center justify-center"
          style={{ backgroundColor: awayColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-90 whitespace-nowrap opacity-80">
            {awayTeam?.abbreviation ?? 'AWAY'}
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
              key={`hash-${(i * 5)}`}
              className="absolute top-1/2 w-2 h-px bg-white/30 transform -translate-y-1/2"
              style={{ left: `${(i * 5) / 100 * 100}%` }}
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
          {firstDownPosition <= 100 && firstDownPosition > ballPosition && (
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
              style={{ color: offenseColor }}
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

        {/* Field Position */}
        <div className="text-white text-sm">
          <span className="text-muted-foreground">Ball at </span>
          <span className="font-bold">
            {ballPosition <= 50
              ? `${homeTeam?.abbreviation} ${ballPosition}`
              : `${awayTeam?.abbreviation} ${100 - ballPosition}`}
          </span>
          <span className="text-muted-foreground text-xs ml-1">
            ({isAttackingRight ? 100 - ballPosition : ballPosition} to go)
          </span>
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

export default FieldVisualization;
