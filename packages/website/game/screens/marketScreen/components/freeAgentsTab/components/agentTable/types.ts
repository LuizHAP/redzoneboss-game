import type { FreeAgentRow } from '@endzone/shared/types/market';
import type { RosterNeed } from '@endzone/shared/types/rosterNeeds';

export interface AgentTableProps {
  agents: FreeAgentRow[];
  needs: Map<string, RosterNeed>;
  canOffer: boolean;
  onOffer: (agent: FreeAgentRow) => void;
}
