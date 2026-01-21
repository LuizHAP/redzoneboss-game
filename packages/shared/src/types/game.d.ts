export interface Game {
    id: string;
    homeTeamId: string;
    awayTeamId: string;
    stadiumId: string;
    scheduledDate: Date;
    seasonYear: number;
    week: number;
    status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
    homeScore: number;
    awayScore: number;
    quarter: number;
    timeRemaining: string;
    possession?: string;
}
export interface Play {
    id: string;
    gameId: string;
    quarter: number;
    time: string;
    down: number;
    distance: number;
    yardLine: number;
    playType: PlayType;
    result: string;
    yardsGained: number;
    playerId?: string;
    description: string;
}
export type PlayType = 'run' | 'pass' | 'punt' | 'field_goal' | 'kickoff' | 'extra_point' | 'two_point_conversion' | 'kneel' | 'spike';
export interface GameSummary {
    game: Game;
    homeTeamStats: TeamGameStats;
    awayTeamStats: TeamGameStats;
    scoringPlays: Play[];
}
export interface TeamGameStats {
    teamId: string;
    totalYards: number;
    passingYards: number;
    rushingYards: number;
    turnovers: number;
    timeOfPossession: string;
    firstDowns: number;
    thirdDownConversions: number;
    thirdDownAttempts: number;
    penalties: number;
    penaltyYards: number;
}
//# sourceMappingURL=game.d.ts.map