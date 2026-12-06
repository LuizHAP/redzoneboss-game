import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';
import type * as React from 'react';

import type { TeamInfo, TacticalPrompt } from '@game/lib/gamePlay/types';

export type TabType = 'play-by-play' | 'stats' | 'decisions';

export interface PauseTabPanelsProps {
  activeTab: TabType;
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
  onClose: () => void;
  aiDecisionMaker: boolean;
  toggleAiDecisionMaker: () => void;
}

export interface PauseModalProps extends Omit<PauseTabPanelsProps, 'activeTab' | 'onClose'> {
  isOpen: boolean;
  onClose: () => void;
  onResume: () => void;
  stadium?: { id: string; name: string; city: string } | null;
  aggressivenessSlot?: React.ReactNode;
}

export interface PauseHeaderProps {
  stadium: { id: string; name: string; city: string } | null;
  onClose: () => void;
}

export interface AiDecidesSwitchProps {
  enabled: boolean;
  onToggle: () => void;
}

export interface PauseTabsProps {
  active: TabType;
  isAwaitingDecision: boolean;
  onSelect: (tab: TabType) => void;
}
