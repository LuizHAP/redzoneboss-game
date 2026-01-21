/**
 * Pause Modal Component
 *
 * Shows detailed game information when paused (ESC key)
 * Contains Play-by-Play, Stats, and Tactical Decisions
 */

import * as React from 'react';
import { X, Play, BookOpen, BarChart3, Crosshair } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { PlayByPlayCommentary } from '../PlayByPlayCommentary';
import { PlayerStatsPanel } from '../PlayerStatsPanel';
import { TacticalPrompts } from '../TacticalPrompts';
import type { SimulationEvent, PlayerGameStats, TeamSimulationStats, SimulationGameState } from '@endzone/shared/types/simulation';
import type { TeamInfo, TacticalPrompt } from '@/lib/gamePlay';

interface PauseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResume: () => void;
  plays: SimulationEvent[];
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  playerStats: PlayerGameStats[];
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  currentTeam: TeamInfo | null;
  gameState: SimulationGameState | null;
  onDecision: (optionId: string) => void;
  stadium?: { id: string; name: string; city: string } | null;
}

type TabType = 'play-by-play' | 'stats' | 'decisions';

export function PauseModal({
  isOpen,
  onClose,
  onResume,
  plays,
  homeTeam,
  awayTeam,
  homeTeamStats,
  awayTeamStats,
  playerStats,
  isAwaitingDecision,
  tacticalPrompt,
  currentTeam,
  gameState,
  onDecision,
  stadium,
}: PauseModalProps) {
  const [activeTab, setActiveTab] = React.useState<TabType>('play-by-play');

  React.useEffect(() => {
    if (isOpen && isAwaitingDecision) {
      setActiveTab('decisions');
    }
  }, [isOpen, isAwaitingDecision]);

  // Handle close and resume automatically
  const handleClose = React.useCallback(() => {
    onClose();
    // Only resume if there's no pending decision
    if (!isAwaitingDecision) {
      onResume();
    }
  }, [onClose, onResume, isAwaitingDecision]);

  if (!isOpen) return null;

  const tabs: Array<{ id: TabType; label: string; icon: React.ElementType }> = [
    { id: 'play-by-play', label: 'Play-by-Play', icon: BookOpen },
    { id: 'stats', label: 'Statistics', icon: BarChart3 },
    { id: 'decisions', label: 'Decisions', icon: Crosshair },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-background rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col border border-primary/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-full bg-primary/20">
              <Play className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Game Paused</h2>
              <p className="text-sm text-muted-foreground">
                {isAwaitingDecision
                  ? 'Make a decision to continue'
                  : 'Press ESC to resume game'}
              </p>
              {stadium && (
                <p className="text-xs text-muted-foreground mt-1">
                  {stadium.name} • {stadium.city}
                </p>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="shrink-0"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-4 border-b border-white/10 bg-muted/10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg transition-all',
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-transparent hover:bg-white/5 text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="text-sm font-medium">{tab.label}</span>
                {tab.id === 'decisions' && isAwaitingDecision && (
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'play-by-play' && (
            <div className="h-[calc(100vh-280px)] min-h-[400px]">
              <PlayByPlayCommentary
                plays={plays}
                className="h-full"
                homeTeamName={homeTeam.name}
                awayTeamName={awayTeam.name}
              />
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="h-full overflow-y-auto">
              <PlayerStatsPanel
                homeTeam={homeTeam}
                awayTeam={awayTeam}
                homeTeamStats={homeTeamStats}
                awayTeamStats={awayTeamStats}
                playerStats={playerStats}
              />
            </div>
          )}

          {activeTab === 'decisions' && (
            <div className="h-full flex items-center justify-center">
              {isAwaitingDecision && tacticalPrompt ? (
                <div className="w-full max-w-2xl">
                  <TacticalPrompts
                    prompt={tacticalPrompt}
                    isAwaitingDecision={isAwaitingDecision}
                    onDecision={onDecision}
                    currentTeam={currentTeam}
                    homeTeam={homeTeam}
                    awayTeam={awayTeam}
                    gameState={gameState}
                  />
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  <Crosshair className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg mb-2">No Decisions Pending</p>
                  <p className="text-sm">
                    Tactical prompts will appear here when you need to make a decision
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center p-6 border-t border-white/10 bg-muted/10">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isAwaitingDecision}
            title={isAwaitingDecision ? 'Make a decision first' : 'Resume game'}
          >
            {isAwaitingDecision ? 'Waiting for Decision' : 'Resume Game (ESC)'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PauseModal;
