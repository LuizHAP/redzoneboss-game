import { CoinTossScene } from '../coinTossScene/coinTossScene';
import { FieldVisualization } from '../fieldVisualization/fieldVisualization';
import { BroadcastControls } from './components/broadcastControls/broadcastControls';
import { GameProgressBar } from './components/gameProgressBar/gameProgressBar';
import { PlayCaption } from './components/playCaption/playCaption';
import { ReplayControls } from './components/replayControls/replayControls';
import type { BroadcastFieldCardProps } from './types';
import { useSketchReplay } from './useSketchReplay';

import { gameProgress } from '@game/lib/gamePlay/gameProgress';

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
  coinTossResult = null,
  controls,
}: BroadcastFieldCardProps) {
  const clock = gameState?.clock;
  const down = gameState?.downAndDistance;
  const isOver = gameState?.phase === 'game_over';
  const replay = useSketchReplay(sequence, controls.onHoldForReplay);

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
          speed={controls.speed}
          replayRun={replay.run}
          replayCount={replay.count}
          replayHighlight={replay.highlight}
        />
      ) : (
        <CoinTossScene homeTeam={homeTeam} awayTeam={awayTeam} result={coinTossResult} />
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PlayCaption caption={caption} homeTeam={homeTeam} awayTeam={awayTeam} />
        <BroadcastControls {...controls} />
        {replay.available && !isOver && (
          <ReplayControls
            slow={replay.slow}
            replaying={replay.replaying}
            onReplay={replay.replay}
            onToggleSlow={replay.toggleSlow}
          />
        )}
      </div>
      <GameProgressBar
        progress={gameProgress(clock?.quarter ?? 1, clock?.timeRemaining ?? 900, isOver)}
      />
    </section>
  );
}
