/**
 * FieldVisualization Component
 *
 * Displays an animated field visualization for the opening kickoff.
 * The field shows kicking team on the left, receiving team on the right.
 * Ball travels left-to-right towards receiving team's end zone, then returns.
 */

import type { KickoffAnimationPhase } from '@endzone/shared/types/ceremony';
import * as React from 'react';

import type { FieldVisualizationProps } from '../../types';

import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

export function FieldVisualization({
  ballCaughtAt,
  returnYards,
  startingYardLine,
  receivingTeam,
  kickingTeam,
  isTouchback,
}: FieldVisualizationProps) {
  const teamText = useTeamTextColor();
  const [phase, setPhase] = React.useState<KickoffAnimationPhase>('kick');

  React.useEffect(() => {
    const kickTimer = setTimeout(() => setPhase('return'), 1000);
    const returnTimer = setTimeout(() => setPhase('done'), 2000);
    return () => {
      clearTimeout(kickTimer);
      clearTimeout(returnTimer);
    };
  }, []);

  // Convert yard positions to visual percentages (0-100%)
  // Field runs left to right: kicking team's goal line (0) -> receiving team's goal line (100)
  // Kickoff from 35-yard line = 35% from left
  // Ball caught at receiving team's yard line = (100 - catchPoint)%
  // Final position = (100 - startingYardLine)%
  const getVisualPosition = (): number => {
    if (phase === 'kick') {
      return 35; // Kickoff from 35-yard line
    }
    if (phase === 'return') {
      // Ball caught position: use actual ballCaughtAt value
      // ballCaughtAt is from receiving team's perspective (0 = their goal line, negative = end zone)
      // Visual position: 100 - ballCaughtAt (so 0 = 100% = right side near their end zone)
      const catchVisual = 100 - Math.max(0, ballCaughtAt);
      return isTouchback ? 100 : catchVisual;
    }
    // Final position from receiving team's perspective (their yard line)
    // Convert to visual: receiving team's 25 = visual 75% (100 - 25)
    return 100 - startingYardLine;
  };

  const visualPosition = getVisualPosition();

  return (
    <div className="relative w-full h-32 bg-gradient-to-r from-green-800 via-green-700 to-green-800 rounded-lg border-2 border-white/20 overflow-hidden">
      {/* Kicking team end zone */}
      <div
        className="absolute top-0 bottom-0 left-0 w-[10%] flex items-center justify-center"
        style={{ backgroundColor: kickingTeam.primaryColor }}
      >
        <span
          className="text-xs font-bold rotate-90 whitespace-nowrap"
          style={{ color: teamText(kickingTeam.secondaryColor, kickingTeam.primaryColor) }}
        >
          {kickingTeam.abbreviation}
        </span>
      </div>

      {/* Receiving team end zone */}
      <div
        className="absolute top-0 bottom-0 right-0 w-[10%] flex items-center justify-center"
        style={{ backgroundColor: receivingTeam.primaryColor }}
      >
        <span
          className="text-xs font-bold -rotate-90 whitespace-nowrap"
          style={{ color: teamText(receivingTeam.secondaryColor, receivingTeam.primaryColor) }}
        >
          {receivingTeam.abbreviation}
        </span>
      </div>

      {/* Yard lines */}
      <div className="absolute inset-y-0 left-[10%] right-[10%]">
        {[10, 20, 30, 40, 50, 40, 30, 20, 10].map((yard, idx) => (
          <div
            key={idx}
            className="absolute top-0 bottom-0 w-px bg-white/30"
            style={{ left: `${(idx + 1) * 10}%` }}
          >
            <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] text-white/50">
              {yard}
            </span>
          </div>
        ))}
      </div>

      {/* Kickoff point marker */}
      <div
        className="absolute top-2 bottom-2 w-1 bg-orange-500 rounded"
        style={{ left: `calc(10% + ${35 * 0.8}%)` }}
      >
        <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] text-orange-400 whitespace-nowrap">
          KICK
        </span>
      </div>

      {/* Ball */}
      <div
        className={cn(
          'absolute top-1/2 -translate-y-1/2 w-4 h-3 bg-amber-800 rounded-full border border-amber-600 shadow-lg transition-all',
          phase === 'kick' && 'duration-100',
          phase === 'return' && 'duration-1000',
          phase === 'done' && 'duration-500'
        )}
        style={{
          left: `calc(10% + ${visualPosition * 0.8}%)`,
          transform: 'translateY(-50%)',
        }}
      />

      {/* Starting position marker - shows where receiving team starts offense */}
      {phase === 'done' && (
        <div
          className="absolute top-2 bottom-2 w-1 bg-yellow-400 rounded animate-pulse"
          style={{ left: `calc(10% + ${(100 - startingYardLine) * 0.8}%)` }}
        >
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-yellow-400 whitespace-nowrap">
            {startingYardLine} YD
          </span>
        </div>
      )}

      {/* Return yards indicator */}
      {phase === 'done' && returnYards > 0 && (
        <div className="absolute bottom-1 right-[12%] text-[10px] text-blue-400">
          +{returnYards} return
        </div>
      )}
    </div>
  );
}
