import type { StandingsTabData } from '@game/server/data/standings/types';

export interface TeamViewProps {
  team: StandingsTabData['team'];
  selectedGameId: string | null;
  isReading: boolean;
  onBack: () => void;
  onGameSelect: (gameId: string | null) => void;
}
