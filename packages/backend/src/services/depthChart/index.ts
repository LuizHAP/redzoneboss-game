import type {
  DepthChartPlayer,
  DepthChartPosition,
  DepthChartConfig,
  DepthChartUpdate,
  DepthChartAnalysis,
} from './types';

/**
 * Default configuration for depth chart management
 */
const DEFAULT_CONFIG: DepthChartConfig = {
  sortByOVR: true,
  respectManualDepth: false,
  minOVRForStarter: 50,
};

/**
 * Service for managing team depth charts based on OVR
 */
export class DepthChartService {
  private config: DepthChartConfig;

  constructor(config: DepthChartConfig = DEFAULT_CONFIG) {
    this.config = config;
  }

  /**
   * Auto-sort players by OVR within a position
   */
  public sortByOVR(players: DepthChartPlayer[]): DepthChartPlayer[] {
    const sorted = [...players].sort(
      (a, b) => b.overallRating - a.overallRating
    );

    return sorted.map((player, index) => ({
      ...player,
      depth: index + 1,
      isStarter: index === 0,
    }));
  }

  /**
   * Update depth chart for a position
   */
  public updateDepthChart(
    players: DepthChartPlayer[],
    starterCount: number = 1
  ): DepthChartUpdate[] {
    const updates: DepthChartUpdate[] = [];
    const sorted = this.config.sortByOVR
      ? this.sortByOVR(players)
      : players;

    sorted.forEach((player, index) => {
      const oldDepth = players.find((p) => p.id === player.id)?.depth ?? 0;
      const oldIsStarter =
        players.find((p) => p.id === player.id)?.isStarter ?? false;

      const newDepth = index + 1;
      const newIsStarter = index < starterCount;

      if (oldDepth !== newDepth || oldIsStarter !== newIsStarter) {
        updates.push({
          playerId: player.id,
          oldDepth,
          newDepth,
          wasStarter: oldIsStarter,
          isStarter: newIsStarter,
        });
      }
    });

    return updates;
  }

  /**
   * Get starters for a position
   */
  public getStarters(
    players: DepthChartPlayer[],
    starterCount: number = 1
  ): DepthChartPlayer[] {
    const sorted = this.config.sortByOVR
      ? this.sortByOVR(players)
      : players.sort((a, b) => a.depth - b.depth);

    return sorted.slice(0, starterCount);
  }

  /**
   * Get backups for a position
   */
  public getBackups(
    players: DepthChartPlayer[],
    starterCount: number = 1
  ): DepthChartPlayer[] {
    const sorted = this.config.sortByOVR
      ? this.sortByOVR(players)
      : players.sort((a, b) => a.depth - b.depth);

    return sorted.slice(starterCount);
  }

  /**
   * Analyze depth chart quality
   */
  public analyzeDepthChart(
    position: string,
    players: DepthChartPlayer[],
    starterCount: number = 1
  ): DepthChartAnalysis {
    const starters = this.getStarters(players, starterCount);
    const backups = this.getBackups(players, starterCount);

    const averageStarterOVR =
      starters.length > 0
        ? starters.reduce((sum, p) => sum + p.overallRating, 0) /
          starters.length
        : 0;

    const averageBackupOVR =
      backups.length > 0
        ? backups.reduce((sum, p) => sum + p.overallRating, 0) / backups.length
        : 0;

    const depthQuality = this.calculateDepthQuality(
      averageStarterOVR,
      averageBackupOVR
    );

    return {
      position,
      starters,
      backups,
      averageStarterOVR,
      averageBackupOVR,
      depthQuality,
    };
  }

  /**
   * Find best available player for a position
   */
  public findBestAvailable(
    players: DepthChartPlayer[]
  ): DepthChartPlayer | null {
    if (players.length === 0) return null;

    const sorted = this.sortByOVR(players);
    return sorted[0];
  }

  /**
   * Organize players by position
   */
  public organizeByPosition(
    players: DepthChartPlayer[]
  ): Map<string, DepthChartPosition> {
    const positionMap = new Map<string, DepthChartPosition>();

    players.forEach((player) => {
      if (!positionMap.has(player.position)) {
        positionMap.set(player.position, {
          position: player.position,
          players: [],
          starterCount: this.getStarterCountForPosition(player.position),
        });
      }

      positionMap.get(player.position)!.players.push(player);
    });

    positionMap.forEach((positionData) => {
      positionData.players = this.sortByOVR(positionData.players);
    });

    return positionMap;
  }

  /**
   * Calculate overall team depth quality
   */
  public calculateTeamDepth(
    positions: Map<string, DepthChartPosition>
  ): number {
    let totalOVR = 0;
    let playerCount = 0;

    positions.forEach((positionData) => {
      positionData.players.forEach((player) => {
        totalOVR += player.overallRating;
        playerCount++;
      });
    });

    return playerCount > 0 ? totalOVR / playerCount : 0;
  }

  /**
   * Get starter count for specific position
   */
  private getStarterCountForPosition(position: string): number {
    const starterCounts: Record<string, number> = {
      QB: 1,
      RB: 1,
      FB: 1,
      WR: 3,
      TE: 1,
      LT: 1,
      LG: 1,
      C: 1,
      RG: 1,
      RT: 1,
      DE: 2,
      DT: 2,
      NT: 1,
      OLB: 2,
      ILB: 2,
      MLB: 1,
      CB: 2,
      FS: 1,
      SS: 1,
      K: 1,
      P: 1,
      LS: 1,
    };

    return starterCounts[position] ?? 1;
  }

  /**
   * Calculate depth quality rating
   */
  private calculateDepthQuality(
    starterOVR: number,
    backupOVR: number
  ): 'elite' | 'good' | 'average' | 'poor' {
    const avgOVR = (starterOVR + backupOVR) / 2;

    if (avgOVR >= 85) return 'elite';
    if (avgOVR >= 75) return 'good';
    if (avgOVR >= 65) return 'average';
    return 'poor';
  }
}

/**
 * Factory function for creating depth chart service
 */
export function createDepthChartService(
  config?: DepthChartConfig
): DepthChartService {
  return new DepthChartService(config);
}

/**
 * Default singleton instance
 */
export const depthChartService = new DepthChartService();
