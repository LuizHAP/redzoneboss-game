import type { HubStandingRow } from '@endzone/shared/types/hub';

export interface DivisionTableProps {
  divisionName: string;
  rows: HubStandingRow[];
  teamId: string;
}
