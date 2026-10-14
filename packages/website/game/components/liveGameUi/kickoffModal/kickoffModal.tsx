/**
 * KickoffModal Component
 *
 * Displays the opening kickoff result showing where the ball
 * will be placed after the return.
 */

import * as React from 'react';

import { FieldVisualization } from './components/fieldVisualization/fieldVisualization';
import type { KickoffModalProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';
import { cn } from '@game/lib/utils';

export function KickoffModal({
  isOpen,
  homeTeam,
  awayTeam,
  result,
  onContinue,
  className,
}: KickoffModalProps) {
  const teamText = useTeamTextColor();
  const [showResult, setShowResult] = React.useState(false);

  // Show result after animation
  React.useEffect(() => {
    if (isOpen) {
      setShowResult(false);
      const timer = setTimeout(() => setShowResult(true), 2500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen]);

  if (!isOpen || !result) return null;

  const kickingTeam = result.kickingTeamId === homeTeam.id ? homeTeam : awayTeam;
  const receivingTeam = result.receivingTeamId === homeTeam.id ? homeTeam : awayTeam;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div
        className={cn(
          'bg-background rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-primary/20',
          className
        )}
      >
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">Opening Kickoff</h2>
            <p className="text-muted-foreground">
              <span style={{ color: teamText(kickingTeam.primaryColor) }}>
                {kickingTeam.abbreviation}
              </span>
              {' kicks off to '}
              <span style={{ color: teamText(receivingTeam.primaryColor) }}>
                {receivingTeam.abbreviation}
              </span>
            </p>
          </div>

          {/* Field Visualization */}
          <div className="mb-6">
            <FieldVisualization
              ballCaughtAt={result.ballCaughtAt}
              returnYards={result.returnYards}
              startingYardLine={result.startingYardLine}
              receivingTeam={receivingTeam}
              kickingTeam={kickingTeam}
              isTouchback={result.isTouchback}
            />
          </div>

          {/* Kickoff Stats */}
          {showResult && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Kick Details */}
              <div className="grid grid-cols-4 gap-2">
                <div className="text-center p-2 rounded-lg bg-muted/50 border">
                  <div className="text-[10px] text-muted-foreground mb-1">Kick From</div>
                  <div className="text-lg font-bold text-orange-500">35 yd</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/50 border">
                  <div className="text-[10px] text-muted-foreground mb-1">Caught At</div>
                  <div className="text-lg font-bold text-red-500">
                    {result.ballCaughtAt <= 0 ? 'End Zone' : `${result.ballCaughtAt} yd`}
                  </div>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/50 border">
                  <div className="text-[10px] text-muted-foreground mb-1">Return</div>
                  <div className="text-lg font-bold text-blue-500">
                    {result.isTouchback ? 'TB' : `+${result.returnYards}`}
                  </div>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/50 border">
                  <div className="text-[10px] text-muted-foreground mb-1">Ball At</div>
                  <div className="text-lg font-bold text-green-500">
                    {result.startingYardLine} yd
                  </div>
                </div>
              </div>

              {/* Kick summary */}
              <div className="text-center text-sm text-muted-foreground">
                {result.isTouchback
                  ? `${result.kickDistance} yard kick into the end zone → Touchback`
                  : `${result.kickDistance} yard kick to the ${Math.max(0, result.ballCaughtAt)} → ${result.returnYards} yard return`}
              </div>

              {/* Starting Position */}
              <div className="text-center p-4 rounded-lg bg-primary/10 border border-primary/20">
                <div className="text-sm text-muted-foreground mb-1">
                  {receivingTeam.city} {receivingTeam.name} starts with the ball
                </div>
                <div className="text-2xl font-bold">
                  <span style={{ color: teamText(receivingTeam.primaryColor) }}>
                    {receivingTeam.abbreviation}
                  </span>{' '}
                  1st & 10 at the{' '}
                  <span className="text-primary">{result.startingYardLine} yard line</span>
                </div>
              </div>

              {/* Continue Button */}
              <Button onClick={onContinue} className="w-full" size="lg">
                Start Game
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export type { KickoffResult } from '@endzone/shared/types/ceremony';
