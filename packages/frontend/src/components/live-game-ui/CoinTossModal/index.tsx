/**
 * CoinTossModal Component
 *
 * Displays the coin toss ceremony at the start of a game.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { AnimatedCoin } from './components/AnimatedCoin';
import { TeamDisplay } from './components/TeamDisplay';
import type {
  CoinTossModalProps,
  CoinSide,
} from './types';

type ExtendedPhase = 'choose_call' | 'flipping' | 'toss_result' | 'choose_decision' | 'final';

export function CoinTossModal({
  isOpen,
  homeTeam,
  awayTeam,
  result,
  onContinue,
  userTeamId,
  onChoicesMade,
  className,
}: CoinTossModalProps) {
  const [phase, setPhase] = React.useState<ExtendedPhase>('choose_call');
  const [userCall, setUserCall] = React.useState<CoinSide | null>(null);
  const [actualResult, setActualResult] = React.useState<CoinSide | null>(null);
  const [userWonToss, setUserWonToss] = React.useState(false);
  const [_finalDecision, setFinalDecision] = React.useState<'receive' | 'defer' | null>(null);

  React.useEffect(() => {
    if (isOpen && !result) {
      setPhase('choose_call');
      setUserCall(null);
      setActualResult(null);
      setUserWonToss(false);
      setFinalDecision(null);
    } else if (isOpen && result) {
      // If result already exists, skip to final phase
      setPhase('final');
    }
  }, [isOpen, result]);

  const handleCallChoice = (call: CoinSide) => {
    setUserCall(call);
    setPhase('flipping');

    // Flip the coin (50/50 chance)
    const coinResult: CoinSide = Math.random() < 0.5 ? 'heads' : 'tails';
    setActualResult(coinResult);

    // Check if user won
    const userWon = call === coinResult;
    setUserWonToss(userWon);

    // Show result after animation
    setTimeout(() => {
      setPhase('toss_result');
    }, 2500);
  };

  const handleDecisionChoice = (decision: 'receive' | 'defer') => {
    setFinalDecision(decision);

    // If opponent won, they choose (AI decides)
    const finalDecisionToUse = userWonToss
      ? decision
      : (Math.random() < 0.8 ? 'receive' : 'defer'); // AI usually receives

    // Notify parent with choices
    if (onChoicesMade) {
      onChoicesMade({
        userCall,
        actualResult,
        userWonToss,
        decision: finalDecisionToUse,
      });
    }

    setPhase('final');
  };

  React.useEffect(() => {
    if (phase === 'toss_result') {
      const timer = setTimeout(() => {
        if (userWonToss) {
          // User won - let them choose
          setPhase('choose_decision');
        } else {
          // Opponent won - auto-decide
          handleDecisionChoice('receive'); // Will be randomized in handler
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, userWonToss]);

  if (!isOpen) return null;

  // For final phase with pre-existing result
  if (phase === 'final' && result) {
    const winningTeam = result.homeWins ? homeTeam : awayTeam;
    const receivingTeam = result.receivingTeamId === homeTeam.id ? homeTeam : awayTeam;
    const kickingTeam = result.kickingTeamId === homeTeam.id ? homeTeam : awayTeam;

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
              <p className="text-muted-foreground">{winningTeam.city} {winningTeam.name} wins the toss!</p>
            </div>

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
          </div>
        </div>
      </div>
    );
  }

  const userTeam = userTeamId === homeTeam.id ? homeTeam : awayTeam;
  const opponentTeam = userTeamId === homeTeam.id ? awayTeam : homeTeam;

  const phaseMessages: Record<ExtendedPhase, string> = {
    choose_call: 'Call the coin toss',
    flipping: 'The coin is in the air...',
    toss_result: userWonToss
      ? `${userTeam.city} ${userTeam.name} wins the toss!`
      : `${opponentTeam.city} ${opponentTeam.name} wins the toss!`,
    choose_decision: 'Choose your decision',
    final: '',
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

          {/* Choose Call Phase */}
          {phase === 'choose_call' && (
            <div className="space-y-4">
              <p className="text-center text-muted-foreground">
                {userTeam.city} {userTeam.name}, call the toss:
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => handleCallChoice('heads')}
                  size="lg"
                  variant="outline"
                  className="h-24 text-xl font-bold"
                >
                  HEADS
                </Button>
                <Button
                  onClick={() => handleCallChoice('tails')}
                  size="lg"
                  variant="outline"
                  className="h-24 text-xl font-bold"
                >
                  TAILS
                </Button>
              </div>
            </div>
          )}

          {/* Flipping Phase */}
          {phase === 'flipping' && (
            <div className="mb-8">
              <AnimatedCoin
                isFlipping={true}
                result={null}
              />
              <p className="text-center mt-4 text-sm text-muted-foreground">
                You called: <span className="text-primary font-bold uppercase">{userCall}</span>
              </p>
            </div>
          )}

          {/* Toss Result Phase */}
          {phase === 'toss_result' && (
            <div className="space-y-6">
              <div className="mb-8">
                <AnimatedCoin
                  isFlipping={false}
                  result={actualResult}
                />
                <p className="text-center mt-4 text-sm text-muted-foreground">
                  Result: <span className="text-primary font-bold uppercase">{actualResult}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <TeamDisplay
                  team={userTeam}
                  isWinner={userWonToss}
                  label="WINS TOSS"
                />
                <TeamDisplay
                  team={opponentTeam}
                  isWinner={!userWonToss}
                  label="WINS TOSS"
                />
              </div>

              {userWonToss && (
                <div className="text-center p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                  <p className="text-green-400 font-bold">You won the toss!</p>
                  <p className="text-sm text-muted-foreground mt-1">Choose your decision</p>
                </div>
              )}

              {!userWonToss && (
                <div className="text-center p-4 rounded-lg bg-orange-500/10 border border-orange-500/20">
                  <p className="text-orange-400 font-bold">Opponent won the toss</p>
                  <p className="text-sm text-muted-foreground mt-1">They are choosing...</p>
                </div>
              )}
            </div>
          )}

          {/* Choose Decision Phase */}
          {phase === 'choose_decision' && userWonToss && (
            <div className="space-y-4">
              <p className="text-center text-muted-foreground">
                Make your decision:
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => handleDecisionChoice('receive')}
                  size="lg"
                  variant="outline"
                  className="h-24 flex flex-col items-center justify-center"
                >
                  <span className="text-xl font-bold">RECEIVE</span>
                  <span className="text-xs text-muted-foreground mt-1">Get the ball first</span>
                </Button>
                <Button
                  onClick={() => handleDecisionChoice('defer')}
                  size="lg"
                  variant="outline"
                  className="h-24 flex flex-col items-center justify-center"
                >
                  <span className="text-xl font-bold">DEFER</span>
                  <span className="text-xs text-muted-foreground mt-1">Kickoff first</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export type { CoinTossResult } from '@endzone/shared/types/ceremony';
