import type {
  CoachChoice,
  GameLevelsView,
} from '@endzone/league/services/teamAggressiveness/types';

export interface AggressivenessControlProps {
  aggressiveness: GameLevelsView | null;
  /** null for a spectator, who has no team to coach */
  userSide: 'home' | 'away' | null;
  onChange: (choice: CoachChoice) => void;
  pendingChoice: CoachChoice | null;
  error: string | null;
  canChange: boolean;
}
