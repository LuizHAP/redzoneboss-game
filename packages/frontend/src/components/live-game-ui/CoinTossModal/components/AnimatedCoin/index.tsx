/**
 * AnimatedCoin Component
 *
 * Displays a 3D animated coin flip for the coin toss ceremony.
 */

import { cn } from '@/lib/utils';
import type { CoinSide } from '../../types';

interface AnimatedCoinProps {
  isFlipping: boolean;
  result: CoinSide | null;
}

export function AnimatedCoin({ isFlipping, result }: AnimatedCoinProps) {
  // Calculate the target rotation based on result
  // If result is null (during flip), default to heads
  const targetRotation = result === 'tails' ? 180 : 0;

  // During flipping, add 5 full rotations (1800deg) for animation effect
  // The animation will end at the correct side based on the result
  const flippingRotation = targetRotation + 1800;

  // Generate dynamic keyframe animation based on result
  const animationName = isFlipping ? 'coin-flip' : 'none';
  const animationEndAngle = isFlipping ? flippingRotation : targetRotation;

  return (
    <div className="relative w-32 h-32 mx-auto perspective-1000">
      <div
        className={cn(
          'w-full h-full relative transform-style-3d',
          !isFlipping && 'transition-transform duration-300'
        )}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateY(${animationEndAngle}deg)`,
          animation: isFlipping ? `coin-flip-${result === 'tails' ? 'tails' : 'heads'} 2s ease-out forwards` : 'none',
        }}
      >
        {/* Heads side */}
        <div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 border-4 border-yellow-700 flex items-center justify-center shadow-lg"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="text-yellow-900 font-bold text-lg">HEADS</div>
        </div>
        {/* Tails side */}
        <div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-500 via-yellow-600 to-yellow-700 border-4 border-yellow-800 flex items-center justify-center shadow-lg"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <div className="text-yellow-900 font-bold text-lg">TAILS</div>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }

        @keyframes coin-flip-heads {
          0% { transform: rotateY(0deg) rotateX(0deg); }
          25% { transform: rotateY(450deg) rotateX(20deg); }
          50% { transform: rotateY(900deg) rotateX(-20deg); }
          75% { transform: rotateY(1350deg) rotateX(10deg); }
          100% { transform: rotateY(1800deg) rotateX(0deg); }
        }

        @keyframes coin-flip-tails {
          0% { transform: rotateY(0deg) rotateX(0deg); }
          25% { transform: rotateY(495deg) rotateX(20deg); }
          50% { transform: rotateY(990deg) rotateX(-20deg); }
          75% { transform: rotateY(1485deg) rotateX(10deg); }
          100% { transform: rotateY(1980deg) rotateX(0deg); }
        }
      `}</style>
    </div>
  );
}
