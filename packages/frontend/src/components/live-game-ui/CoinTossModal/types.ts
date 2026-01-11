/**
 * CoinTossModal Types
 */

import type {
  CoinTossResult,
  CoinTossAnimationPhase,
  CoinSide,
} from '@endzone/shared/types/ceremony';

/**
 * Basic team info needed for display
 */
export interface TeamDisplayInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
}

/**
 * Props for the CoinTossModal component
 */
export interface CoinTossModalProps {
  isOpen: boolean;
  homeTeam: TeamDisplayInfo;
  awayTeam: TeamDisplayInfo;
  result: CoinTossResult | null;
  onContinue: () => void;
  className?: string;
}

// Re-export shared types
export type { CoinTossResult, CoinTossAnimationPhase, CoinSide };
