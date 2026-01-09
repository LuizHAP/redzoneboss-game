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
  // Determine field orientation based on quarter (teams switch sides each quarter)
  const isFieldReversed = quarter % 2 === 0; // Even quarters have reversed field orientation

  // Calculate position percentages
  // In normal orientation: 0 = home endzone, 100 = away endzone
  // In reversed orientation: 0 = away endzone, 100 = home endzone
  const ballPosition = isFieldReversed ? 100 - lineOfScrimmage : lineOfScrimmage;
  const firstDownPosition = Math.min(100, isFieldReversed ? 100 - firstDownMarker : firstDownMarker);

  // Get team colors (swap if field is reversed)
  const homeColor = (isFieldReversed ? awayTeam : homeTeam)?.primaryColor ?? '#1a1a2e';
  const awayColor = (isFieldReversed ? homeTeam : awayTeam)?.primaryColor ?? '#0f3460';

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
        {/* End Zones */}
        <div
          className="absolute left-0 top-0 bottom-0 w-[10%] flex items-center justify-center"
          style={{ backgroundColor: homeColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-[-90deg] whitespace-nowrap opacity-80">
            {(isFieldReversed ? awayTeam : homeTeam)?.abbreviation ?? 'HOME'}
          </span>
        </div>
        <div
          className="absolute right-0 top-0 bottom-0 w-[10%] flex items-center justify-center"
          style={{ backgroundColor: awayColor }}
        >
          <span className="text-white font-bold text-xs sm:text-sm rotate-90 whitespace-nowrap opacity-80">
            {(isFieldReversed ? homeTeam : awayTeam)?.abbreviation ?? 'AWAY'}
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
                  backgroundColor: isHomePossession ? homeColor : awayColor,
                }}
              />
            </div>
          </div>

          {/* Direction Arrow */}
          <div
            className="absolute top-1/2 transform -translate-y-1/2 z-15 transition-all duration-500 animate-bounce"
            style={{
              left: `${(ballPosition / 100) * 100}%`,
              transform: `translateX(${isHomePossession ? '25px' : '-35px'}) translateY(-50%) ${isFieldReversed ? 'scaleX(-1)' : ''}`,
            }}
          >
            <div
              className={cn(
                'text-white/80 text-2xl font-bold drop-shadow-lg',
                isHomePossession ? (isFieldReversed ? 'rotate-180 scale-x-[-1]' : '') : (isFieldReversed ? '' : 'rotate-180 scale-x-[-1]')
              )}
              style={{ color: isHomePossession ? homeColor : awayColor }}
            >
              →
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
                backgroundColor: isHomePossession ? homeColor : awayColor,
              }}
            />
            <span className="text-white text-sm font-medium">
              {isHomePossession ? (isFieldReversed ? awayTeam?.abbreviation : homeTeam?.abbreviation) : (isFieldReversed ? homeTeam?.abbreviation : awayTeam?.abbreviation)}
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
              ? `OWN ${ballPosition}`
              : `OPP ${100 - ballPosition}`}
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
