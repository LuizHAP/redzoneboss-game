/**
 * CoinTossModal Component
 *
 * Displays the coin toss ceremony at the start of a game.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AnimatedCoin } from './components/AnimatedCoin';
import { TeamDisplay } from './components/TeamDisplay';
import type {
  CoinTossModalProps,
  CoinTossAnimationPhase,
  CoinSide,
} from './types';

export function CoinTossModal({
  isOpen,
  homeTeam,
  awayTeam,
  result,
  onContinue,
  className,
}: CoinTossModalProps) {
  const [phase, setPhase] = React.useState<CoinTossAnimationPhase>('intro');
  const [coinSide, setCoinSide] = React.useState<CoinSide | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setPhase('intro');
      setCoinSide(null);
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen && phase === 'intro') {
      const timer = setTimeout(() => {
        setPhase('flipping');
        setCoinSide(result?.homeWins ? 'heads' : 'tails');
      }, 1000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, phase, result?.homeWins]);

  React.useEffect(() => {
    if (phase === 'flipping') {
      const timer = setTimeout(() => setPhase('result'), 2000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase]);

  if (!isOpen || !result) return null;

  const winningTeam = result.homeWins ? homeTeam : awayTeam;
  const receivingTeam = result.receivingTeamId === homeTeam.id ? homeTeam : awayTeam;
  const kickingTeam = result.kickingTeamId === homeTeam.id ? homeTeam : awayTeam;

  const phaseMessages: Record<CoinTossAnimationPhase, string> = {
    intro: 'The coin is in the air...',
    flipping: 'Flipping...',
    result: `${winningTeam.city} ${winningTeam.name} wins the toss!`,
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div
        className={cn(
          'bg-background rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-primary/20',
          className
        )}
      >
        <div className="p-6 sm:p-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">Coin Toss</h2>
            <p className="text-muted-foreground">{phaseMessages[phase]}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <TeamDisplay
              team={awayTeam}
              isWinner={phase === 'result' && !result.homeWins}
              label="WINS TOSS"
            />
            <TeamDisplay
              team={homeTeam}
              isWinner={phase === 'result' && result.homeWins}
              label="WINS TOSS"
            />
          </div>

          <div className="mb-8">
            <AnimatedCoin
              isFlipping={phase === 'flipping'}
              result={phase === 'result' ? coinSide : null}
            />
          </div>

          {phase === 'result' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center p-4 rounded-lg bg-muted/50 border">
                <div className="text-sm text-muted-foreground mb-1">Decision</div>
                <div className="text-lg font-bold">
                  {winningTeam.abbreviation} elects to{' '}
                  <span className="text-primary">
                    {result.decision === 'receive' ? 'RECEIVE' : 'DEFER'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                  <div className="text-sm text-muted-foreground mb-1">Receiving</div>
                  <div className="text-xl font-bold" style={{ color: receivingTeam.primaryColor }}>
                    {receivingTeam.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {receivingTeam.city} {receivingTeam.name}
                  </div>
                </div>
                <div className="text-center p-4 rounded-lg bg-orange-500/10 border border-orange-500/20">
                  <div className="text-sm text-muted-foreground mb-1">Kicking</div>
                  <div className="text-xl font-bold" style={{ color: kickingTeam.primaryColor }}>
                    {kickingTeam.abbreviation}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {kickingTeam.city} {kickingTeam.name}
                  </div>
                </div>
              </div>

              <Button onClick={onContinue} className="w-full" size="lg">
                Continue to Kickoff
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export type { CoinTossResult } from '@endzone/shared/types/ceremony';
