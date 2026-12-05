/**
 * Pause Modal Component
 *
 * Shows detailed game information when paused (ESC key)
 * Contains Play-by-Play, Stats, and Tactical Decisions
 */

import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';
import { X, Play, BookOpen, BarChart3, Crosshair, Bot } from 'lucide-react';
import * as React from 'react';

import { PlayByPlayCommentary } from '../playByPlayCommentary';
import { PlayerStatsPanel } from '../playerStatsPanel';
import { TacticalPrompts } from '../tacticalPrompts';

import { Button } from '@game/components/ui/button/button';
import type { TeamInfo, TacticalPrompt } from '@game/lib/gamePlay/types';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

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
  aiDecisionMaker: boolean;
  toggleAiDecisionMaker: () => void;
  aggressivenessSlot?: React.ReactNode;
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
  aiDecisionMaker,
  toggleAiDecisionMaker,
  aggressivenessSlot,
}: PauseModalProps) {
  const [activeTab, setActiveTab] = React.useState<TabType>('stats');

  React.useEffect(() => {
    if (isOpen) {
      if (isAwaitingDecision) {
        setActiveTab('decisions');
      } else {
        setActiveTab('stats');
      }
    }
  }, [isOpen, isAwaitingDecision]);

  // Handle close and resume automatically
  const handleClose = React.useCallback(() => {
    onClose();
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
      role="presentation"
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        role="presentation"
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
              <p className="text-sm text-muted-foreground">Press ESC or click outside to resume</p>
              {stadium && (
                <p className="text-xs text-muted-foreground mt-1">
                  {stadium.name} • {stadium.city}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* AI Decision Maker Toggle */}
            <button
              onClick={toggleAiDecisionMaker}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                aiDecisionMaker
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
                  : 'bg-white/5 text-muted-foreground hover:bg-white/10 border border-white/10'
              )}
              title={
                aiDecisionMaker
                  ? 'AI Decision Maker is ON - Click to disable'
                  : 'AI Decision Maker is OFF - Click to enable'
              }
            >
              <Bot className="h-4 w-4" />
              <span className="hidden sm:inline">AI: {aiDecisionMaker ? 'ON' : 'OFF'}</span>
            </button>
            <Button variant="ghost" size="icon" onClick={handleClose} className="shrink-0">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {aggressivenessSlot !== undefined && (
          <div className="flex flex-col gap-2 border-b border-white/10 p-4">
            {aggressivenessSlot}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 p-4 border-b border-white/10 bg-muted/10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  trackEvent('feature_used', { feature: 'live.pause_menu_tab' });
                  setActiveTab(tab.id);
                }}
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
                    onClose={handleClose}
                    toggleAiDecisionMaker={toggleAiDecisionMaker}
                    aiDecisionMaker={aiDecisionMaker}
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
          {isAwaitingDecision && (
            <p className="text-sm text-muted-foreground">Make a decision to continue</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default PauseModal;
