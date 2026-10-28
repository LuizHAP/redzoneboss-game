import type { GameRecord, GameRecordTeam } from '@game/server/data/standings/types';

export type RecordTeam = Pick<
  GameRecordTeam,
  'id' | 'name' | 'city' | 'abbreviation' | 'primaryColor' | 'secondaryColor' | 'logoUrl'
>;

export type RecordGame = Omit<GameRecord, 'homeTeam' | 'awayTeam'> & {
  homeTeam: RecordTeam;
  awayTeam: RecordTeam;
};

export interface GameRecordsProps {
  games: RecordGame[];
  isLoading?: boolean;
  pagination?: {
    limit: number;
    offset: number;
  };
  onPageChange?: (offset: number) => void;
  onStatusFilter?: (status: string) => void;
  onWeekFilter?: (week: number | null) => void;
  statusFilter?: string;
  weekFilter?: number | null;
  totalWeeks?: number | null;
  onGameClick?: (gameId: string) => void;
}
