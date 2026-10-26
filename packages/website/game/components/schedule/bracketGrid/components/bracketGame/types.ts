import type { BracketSlot } from '../../types';

export interface BracketGameProps {
  slot: BracketSlot;
  seeds: Record<string, number>;
  userTeamId?: string;
}
