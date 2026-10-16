import { FieldVisualization } from '../fieldVisualization/fieldVisualization';
import { BroadcastControls } from './components/broadcastControls/broadcastControls';
import { GameProgressBar } from './components/gameProgressBar/gameProgressBar';
import { PlayCaption } from './components/playCaption/playCaption';
import type { BroadcastFieldCardProps } from './types';

import { gameProgress } from '@game/lib/gamePlay/gameProgress';

const CEREMONY_LINES: Record<string, string> = {
  coin_toss: 'Coin Toss in Progress...',
  kickoff_pending: 'Preparing for Kickoff...',
  kickoff_result: 'Preparing for Kickoff...',
};

/**
 * The broadcast's field card: the field and its replay, the play on the field with the controls
 * under it, and how much of the game has been played.
 */
export function BroadcastFieldCard({
  gameState,
  homeTeam,
  awayTeam,
  sequence,
  caption,
  ceremonyPhase,
  controls,
}: BroadcastFieldCardProps) {
  const clock = gameState?.clock;
  const down = gameState?.downAndDistance;
  const isOver = gameState?.phase === 'game_over';

  return (
    <section
      aria-label="Field"
      data-testid="broadcast-field-card"
      className="rounded-lg border border-broadcast-line bg-broadcast-surface px-3.5 pb-3.5 pt-2"
    >
      {ceremonyPhase === 'none' ? (
        <FieldVisualization
          lineOfScrimmage={down?.lineOfScrimmage ?? 25}
          firstDownMarker={down?.firstDownMarker ?? 35}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          isHomePossession={gameState?.possession?.isHome ?? true}
          quarter={clock?.quarter ?? 1}
          sequence={sequence}
        />
      ) : (
        <div className="mt-10 flex h-[190px] items-center justify-center rounded-lg border border-broadcast-line bg-[#2b6631] text-center text-white/70 sm:h-[230px] lg:h-[260px]">
          <div>
            <p className="font-display text-lg tracking-wide">Game Starting Soon</p>
            <p className="text-sm">{CEREMONY_LINES[ceremonyPhase]}</p>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PlayCaption caption={caption} homeTeam={homeTeam} awayTeam={awayTeam} />
        <BroadcastControls {...controls} />
      </div>
      <GameProgressBar
        progress={gameProgress(clock?.quarter ?? 1, clock?.timeRemaining ?? 900, isOver)}
      />
    </section>
  );
}
