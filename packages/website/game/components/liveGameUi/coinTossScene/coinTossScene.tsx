import * as React from 'react';

import { CoinFace } from './components/coinFace/coinFace';
import type { CoinTossSceneProps } from './types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { COIN_FLIP_MS } from '@game/lib/gamePlay/coinToss';

// The coin tumbles end over end, so from the stands it flattens to its edge and back on each half
// turn; five turns land it on the home face, five and a half on the away one.
const FLIGHT = `
@keyframes coin-toss-home {
  0% { transform: translateY(0) rotateX(0deg); }
  45% { transform: translateY(-58px) rotateX(900deg); }
  100% { transform: translateY(0) rotateX(1800deg); }
}
@keyframes coin-toss-away {
  0% { transform: translateY(0) rotateX(0deg); }
  45% { transform: translateY(-58px) rotateX(990deg); }
  100% { transform: translateY(0) rotateX(1980deg); }
}
@keyframes coin-toss-shadow {
  0%, 100% { transform: scale(1); opacity: 0.45; }
  45% { transform: scale(0.55); opacity: 0.2; }
}`;

/**
 * The pre-game coin toss on the field: a coin with each team's mark on a face flies over its
 * shadow and lands on the winner, then the result is read out. Nobody calls it.
 */
export function CoinTossScene({ homeTeam, awayTeam, result }: CoinTossSceneProps) {
  const still = usePrefersReducedMotion();
  const [flown, setFlown] = React.useState<CoinTossSceneProps['result']>(null);

  React.useEffect(() => {
    if (result === null || still) return undefined;
    const timer = setTimeout(() => setFlown(result), COIN_FLIP_MS);
    return () => clearTimeout(timer);
  }, [result, still]);

  const landed = result !== null && (still || flown === result);
  const flying = result !== null && !landed;
  const winner = result?.homeWins === false ? awayTeam : homeTeam;
  const receiver = result?.receivingTeamId === homeTeam.id ? homeTeam : awayTeam;
  const face = result?.homeWins === false ? 'away' : 'home';

  return (
    <div
      data-testid="coin-toss-scene"
      className="relative mt-10 flex h-[190px] flex-col items-center justify-center overflow-hidden rounded-lg border border-broadcast-line bg-[#2b6631] sm:h-[230px] lg:h-[260px]"
    >
      <style>{FLIGHT}</style>
      <div aria-hidden="true" className="absolute inset-y-0 left-1/2 w-[2px] bg-white/35" />
      <div className="relative h-24 w-24 [perspective:700px]">
        <div
          aria-hidden="true"
          className="absolute -bottom-3 left-1/2 h-3 w-20 -translate-x-1/2 rounded-full bg-black/50 blur-[2px]"
          style={
            flying ? { animation: `coin-toss-shadow ${COIN_FLIP_MS}ms ease-in-out` } : undefined
          }
        />
        <div
          data-testid="coin"
          data-landed={landed ? face : undefined}
          className="relative h-full w-full [transform-style:preserve-3d]"
          style={
            flying
              ? {
                  animation: `coin-toss-${face} ${COIN_FLIP_MS}ms cubic-bezier(.3,.7,.4,1) forwards`,
                }
              : { transform: face === 'away' && landed ? 'rotateX(180deg)' : undefined }
          }
        >
          <CoinFace team={homeTeam} side="home" />
          <CoinFace team={awayTeam} side="away" />
        </div>
      </div>
      <div aria-live="polite" className="relative mt-6 text-center text-white">
        {landed ? (
          <>
            <p className="font-display text-lg tracking-wide">
              <TeamLabel team={winner} className="align-middle" /> wins the toss and defers
            </p>
            <p className="text-sm text-white/75">
              <TeamLabel team={receiver} className="align-middle" /> will receive
            </p>
          </>
        ) : (
          <p className="font-display text-lg tracking-wide">The coin is in the air</p>
        )}
      </div>
    </div>
  );
}
