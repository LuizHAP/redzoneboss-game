/**
 * KickoffModal Types
 */

import type {
  KickoffResult,
  KickoffAnimationPhase,
} from '@endzone/shared/types/ceremony';
import type { TeamDisplayInfo } from '../CoinTossModal/types';

/**
 * Props for the KickoffModal component
 */
export interface KickoffModalProps {
  isOpen: boolean;
  homeTeam: TeamDisplayInfo;
  awayTeam: TeamDisplayInfo;
  result: KickoffResult | null;
  onContinue: () => void;
  className?: string;
}

/**
 * Props for the FieldVisualization sub-component
 */
export interface FieldVisualizationProps {
  kickDistance: number;
  ballCaughtAt: number;
  returnYards: number;
  startingYardLine: number;
  receivingTeam: TeamDisplayInfo;
  kickingTeam: TeamDisplayInfo;
  isTouchback: boolean;
}

// Re-export shared types
export type { KickoffResult, KickoffAnimationPhase, TeamDisplayInfo };
