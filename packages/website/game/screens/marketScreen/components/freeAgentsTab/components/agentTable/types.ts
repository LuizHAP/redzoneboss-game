import type { FreeAgentRow } from '@endzone/shared/types/market';

export interface AgentTableProps {
  agents: FreeAgentRow[];
  canOffer: boolean;
  onOffer: (agent: FreeAgentRow) => void;
}
