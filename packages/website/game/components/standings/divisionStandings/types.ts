import type { TeamStanding } from '@game/server/data/standings/types';

export type StandingRow = Pick<
  TeamStanding,
  | 'teamId'
  | 'teamName'
  | 'teamCity'
  | 'abbreviation'
  | 'primaryColor'
  | 'secondaryColor'
  | 'logoUrl'
  | 'wins'
  | 'losses'
  | 'ties'
  | 'pointsFor'
  | 'pointsAgainst'
>;

export interface DivisionStandingsProps {
  standings: Partial<Record<string, Partial<Record<string, StandingRow[]>>>>;
  selectedConference?: 'AFC' | 'NFC' | null;
  teamId?: string | undefined;
  onTeamClick?: (teamId: string) => void;
}
