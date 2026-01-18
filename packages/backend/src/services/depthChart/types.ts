export interface DepthChartPlayer {
  id: string;
  name: string;
  position: string;
  overallRating: number;
  depth: number;
  isStarter: boolean;
}

export interface DepthChartPosition {
  position: string;
  players: DepthChartPlayer[];
  starterCount: number;
}

export interface DepthChartConfig {
  sortByOVR: boolean;
  respectManualDepth: boolean;
  minOVRForStarter: number;
}

export interface DepthChartUpdate {
  playerId: string;
  oldDepth: number;
  newDepth: number;
  wasStarter: boolean;
  isStarter: boolean;
}

export interface DepthChartAnalysis {
  position: string;
  starters: DepthChartPlayer[];
  backups: DepthChartPlayer[];
  averageStarterOVR: number;
  averageBackupOVR: number;
  depthQuality: 'elite' | 'good' | 'average' | 'poor';
}
