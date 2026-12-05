import { Crosshair } from 'lucide-react';

import { PlayByPlayCommentary } from '../../../playByPlayCommentary';
import { PlayerStatsPanel } from '../../../playerStatsPanel';
import { TacticalPrompts } from '../../../tacticalPrompts';
import type { PauseTabPanelsProps } from '../../types';

export function PauseTabPanels(props: PauseTabPanelsProps) {
  const { activeTab, homeTeam, awayTeam, isAwaitingDecision, tacticalPrompt } = props;

  return (
    <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto p-3.5 min-[560px]:p-5">
      {activeTab === 'play-by-play' && (
        <div className="h-[calc(100vh-280px)] min-h-[400px]">
          <PlayByPlayCommentary
            plays={props.plays}
            className="h-full"
            homeTeamName={homeTeam.name}
            awayTeamName={awayTeam.name}
            homeTeamId={homeTeam.id}
            awayTeamId={awayTeam.id}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
          />
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="h-full overflow-y-auto">
          <PlayerStatsPanel
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            homeTeamStats={props.homeTeamStats}
            awayTeamStats={props.awayTeamStats}
            playerStats={props.playerStats}
          />
        </div>
      )}

      {activeTab === 'decisions' && (
        <div className="flex h-full items-center justify-center">
          {isAwaitingDecision && tacticalPrompt ? (
            <div className="w-full max-w-2xl">
              <TacticalPrompts
                prompt={tacticalPrompt}
                isAwaitingDecision={isAwaitingDecision}
                onDecision={props.onDecision}
                onClose={props.onClose}
                toggleAiDecisionMaker={props.toggleAiDecisionMaker}
                aiDecisionMaker={props.aiDecisionMaker}
                currentTeam={props.currentTeam}
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                gameState={props.gameState}
              />
            </div>
          ) : (
            <div className="text-center text-broadcast-muted">
              <Crosshair className="mx-auto mb-4 h-12 w-12 opacity-50" aria-hidden="true" />
              <p className="mb-2 text-lg">Nenhuma decisão pendente</p>
              <p className="text-sm">
                As decisões de 4ª descida aparecem aqui quando precisam de você
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
