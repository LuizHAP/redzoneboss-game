import type { StandingRow } from '../../types';

export interface DivisionBlockProps {
  title: string;
  teams: StandingRow[];
  teamId?: string | undefined;
  onTeamClick?: (teamId: string) => void;
}
