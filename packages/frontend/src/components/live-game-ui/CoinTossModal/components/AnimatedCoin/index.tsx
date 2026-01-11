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
  return (
    <div className="relative w-32 h-32 mx-auto perspective-1000">
      <div
        className={cn(
          'w-full h-full relative transform-style-3d transition-transform duration-1000',
          isFlipping && 'animate-coin-flip'
        )}
        style={{
          transformStyle: 'preserve-3d',
          transform: result === 'tails' ? 'rotateY(180deg)' : 'rotateY(0deg)',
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
        @keyframes coin-flip {
          0% { transform: rotateY(0deg) rotateX(0deg); }
          25% { transform: rotateY(450deg) rotateX(20deg); }
          50% { transform: rotateY(900deg) rotateX(-20deg); }
          75% { transform: rotateY(1350deg) rotateX(10deg); }
          100% { transform: rotateY(1800deg) rotateX(0deg); }
        }
        .animate-coin-flip { animation: coin-flip 2s ease-out forwards; }
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
      `}</style>
    </div>
  );
}
