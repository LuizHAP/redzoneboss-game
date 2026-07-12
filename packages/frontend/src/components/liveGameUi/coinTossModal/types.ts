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
 * Coin toss choices made by user
 */
export interface CoinTossChoices {
  userCall: CoinSide | null;
  actualResult: CoinSide | null;
  userWonToss: boolean;
  decision: 'receive' | 'defer';
}

/**
 * Props for the CoinTossModal component
 */
export interface CoinTossModalProps {
  isOpen: boolean;
  homeTeam: TeamDisplayInfo;
  awayTeam: TeamDisplayInfo;
  userTeamId: string | null;
  result: CoinTossResult | null;
  onContinue: () => void;
  onChoicesMade?: (choices: CoinTossChoices) => void;
  className?: string;
}

// Re-export shared types
export type { CoinTossResult, CoinTossAnimationPhase, CoinSide };
