/**
 * Game Field Section
 *
 * Stadium banner plus the middle slot of the broadcast: the live field once the
 * ceremony is over and the user has the field toggled on, or the pre-game
 * placeholder while the coin toss / kickoff is still running.
 */

import type { CeremonyPhase } from '@endzone/shared/types/ceremony';
import type { SimulationGameState } from '@endzone/shared/types/simulation';

import { FieldVisualization } from '../fieldVisualization/fieldVisualization';

import { NO_HIGHLIGHTS } from '@game/lib/gamePlay/noHighlights';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

export interface GameFieldSectionProps {
  ceremonyPhase: CeremonyPhase;
  showField: boolean;
  gameState: SimulationGameState | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  stadium?: { id: string; name: string; city: string } | null | undefined;
  highlights?: FieldHighlight[];
}

export function GameFieldSection({
  ceremonyPhase,
  showField,
  gameState,
  homeTeam,
  awayTeam,
  stadium,
  highlights = NO_HIGHLIGHTS,
}: GameFieldSectionProps) {
  return (
    <>
      {/* Stadium Display */}
      {stadium && (
        <div className="text-center p-4 border border-white/10 rounded-lg bg-gradient-to-r from-zinc-800/50 to-zinc-900/50">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <div className="w-4 h-4 rounded-full bg-green-600"></div>
            <span className="text-sm font-medium">
              {stadium.name} - {stadium.city}
            </span>
          </div>
        </div>
      )}

      {/* Field Visualization - Only show after coin toss and when toggled on */}
      {ceremonyPhase === 'none' && showField && (
        <FieldVisualization
          lineOfScrimmage={gameState?.downAndDistance?.lineOfScrimmage ?? 25}
          firstDownMarker={gameState?.downAndDistance?.firstDownMarker ?? 35}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          isHomePossession={gameState?.possession?.isHome ?? true}
          down={gameState?.downAndDistance?.down ?? 1}
          distance={gameState?.downAndDistance?.distance ?? 10}
          quarter={gameState?.clock?.quarter ?? 1}
          highlights={highlights}
        />
      )}

      {/* Pre-game placeholder */}
      {ceremonyPhase !== 'none' && (
        <div className="relative w-full rounded-lg overflow-hidden border border-white/10 bg-gradient-to-r from-green-800 via-green-700 to-green-800">
          <div className="h-48 sm:h-56 md:h-64 lg:h-72 flex items-center justify-center">
            <div className="text-center text-white/60">
              <div className="text-4xl mb-2">🏈</div>
              <p className="text-lg font-bold">Game Starting Soon</p>
              <p className="text-sm">
                {ceremonyPhase === 'coin_toss' && 'Coin Toss in Progress...'}
                {(ceremonyPhase === 'kickoff_pending' || ceremonyPhase === 'kickoff_result') &&
                  'Preparing for Kickoff...'}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
