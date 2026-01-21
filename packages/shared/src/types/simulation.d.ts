/**
 * Simulation Engine Types
 *
 * This file contains all types and interfaces for the play-by-play
 * game simulation engine. The engine is decoupled from the UI and
 * can be tested independently.
 */
import { PlayType } from './game';
export interface QBAttributes {
    armStrength: number;
    accuracy: number;
    vision: number;
    composure: number;
    scrambling: number;
    decisionMaking: number;
}
export interface RBAttributes {
    speed: number;
    power: number;
    vision: number;
    elusiveness: number;
    catching: number;
    passBlocking: number;
}
export interface WRAttributes {
    speed: number;
    routeRunning: number;
    catching: number;
    release: number;
    yac: number;
    jumpBall: number;
}
export interface TEAttributes {
    speed: number;
    routeRunning: number;
    catching: number;
    blocking: number;
    yac: number;
}
export interface OLAttributes {
    runBlocking: number;
    passBlocking: number;
    strength: number;
    awareness: number;
}
export interface DLAttributes {
    passRush: number;
    runStop: number;
    strength: number;
    speed: number;
}
export interface LBAttributes {
    tackling: number;
    coverage: number;
    passRush: number;
    runStop: number;
    awareness: number;
}
export interface DBAttributes {
    coverage: number;
    tackling: number;
    ballHawk: number;
    speed: number;
    press: number;
}
export interface KickerAttributes {
    kickPower: number;
    accuracy: number;
    clutch: number;
}
export interface PunterAttributes {
    kickPower: number;
    accuracy: number;
    hangTime: number;
}
export type PlayerAttributes = {
    type: 'QB';
    attributes: QBAttributes;
} | {
    type: 'RB';
    attributes: RBAttributes;
} | {
    type: 'WR';
    attributes: WRAttributes;
} | {
    type: 'TE';
    attributes: TEAttributes;
} | {
    type: 'OL';
    attributes: OLAttributes;
} | {
    type: 'DL';
    attributes: DLAttributes;
} | {
    type: 'LB';
    attributes: LBAttributes;
} | {
    type: 'DB';
    attributes: DBAttributes;
} | {
    type: 'K';
    attributes: KickerAttributes;
} | {
    type: 'P';
    attributes: PunterAttributes;
};
export type GamePhase = 'pre_game' | 'coin_toss' | 'kickoff' | 'normal_play' | 'two_minute_warning' | 'halftime' | 'overtime' | 'game_over';
export type DriveResult = 'touchdown' | 'field_goal' | 'punt' | 'turnover_downs' | 'interception' | 'fumble' | 'safety' | 'end_of_half' | 'end_of_game';
export interface FieldPosition {
    yardLine: number;
    side: 'own' | 'opponent';
}
export interface DownAndDistance {
    down: 1 | 2 | 3 | 4;
    distance: number;
    lineOfScrimmage: number;
    firstDownMarker: number;
}
export interface GameClock {
    quarter: 1 | 2 | 3 | 4 | 5;
    timeRemaining: number;
    playClockRemaining: number;
    isRunning: boolean;
}
export interface GameScore {
    home: number;
    away: number;
    homeByQuarter: [number, number, number, number, number];
    awayByQuarter: [number, number, number, number, number];
}
export interface Possession {
    teamId: string;
    isHome: boolean;
    driveNumber: number;
    drivePlays: number;
    driveYards: number;
    driveStartTime: number;
    driveStartYardLine: number;
}
export type PlayResult = 'complete' | 'incomplete' | 'interception' | 'touchdown' | 'fumble' | 'fumble_lost' | 'sack' | 'rush' | 'first_down' | 'field_goal_good' | 'field_goal_miss' | 'extra_point_good' | 'extra_point_miss' | 'two_point_good' | 'two_point_miss' | 'punt' | 'touchback' | 'fair_catch' | 'return' | 'safety' | 'penalty' | 'kneel' | 'spike';
export interface PlayOutcome {
    playType: PlayType;
    result: PlayResult;
    yardsGained: number;
    isFirstDown: boolean;
    isTurnover: boolean;
    isScoring: boolean;
    scoringType?: 'touchdown' | 'field_goal' | 'safety' | 'extra_point' | 'two_point';
    scoringTeamId?: string;
    pointsScored?: number;
    primaryPlayerId?: string;
    secondaryPlayerId?: string;
    description: string;
    timeElapsed: number;
    penalties?: PenaltyOutcome[];
    offenseTeamId?: string;
    offenseTeamAbbreviation?: string;
    offenseTeamPrimaryColor?: string;
    offenseTeamSecondaryColor?: string;
    offenseTeamLogoUrl?: string;
}
export interface PenaltyOutcome {
    penaltyType: PenaltyType;
    teamId: string;
    playerId?: string;
    yards: number;
    enforced: boolean;
    declined: boolean;
    offsetting: boolean;
    description: string;
}
export type PenaltyType = 'false_start' | 'offsides' | 'holding' | 'pass_interference' | 'delay_of_game' | 'illegal_formation' | 'illegal_motion' | 'facemask' | 'roughing_the_passer' | 'unnecessary_roughness' | 'illegal_contact' | 'encroachment' | 'neutral_zone_infraction' | 'unsportsmanlike_conduct';
export type OffensivePlayCall = {
    type: 'run';
    direction: 'left' | 'middle' | 'right';
    runner?: string;
} | {
    type: 'pass';
    depth: 'short' | 'medium' | 'deep';
    primaryTarget?: string;
} | {
    type: 'play_action';
    depth: 'short' | 'medium' | 'deep';
} | {
    type: 'screen';
    direction: 'left' | 'right';
    target: 'rb' | 'wr';
} | {
    type: 'draw';
    runner?: string;
} | {
    type: 'qb_sneak';
} | {
    type: 'kneel';
} | {
    type: 'spike';
} | {
    type: 'punt';
} | {
    type: 'field_goal';
} | {
    type: 'extra_point';
} | {
    type: 'two_point';
};
export type DefensivePlayCall = {
    type: 'man_coverage';
    blitz: boolean;
} | {
    type: 'zone_coverage';
    zone: 'cover2' | 'cover3' | 'cover4';
} | {
    type: 'blitz';
    rushers: number;
} | {
    type: 'goal_line';
} | {
    type: 'prevent';
} | {
    type: 'punt_return';
} | {
    type: 'field_goal_block';
} | {
    type: 'kickoff_return';
};
export interface SimulationGameState {
    gameId: string;
    homeTeamId: string;
    awayTeamId: string;
    phase: GamePhase;
    clock: GameClock;
    score: GameScore;
    possession: Possession | null;
    downAndDistance: DownAndDistance | null;
    isKickoff: boolean;
    receivingTeamId: string | null;
    homeTimeouts: number;
    awayTimeouts: number;
    homeChallenges: number;
    awayChallenges: number;
}
export interface SimulationTeamRoster {
    teamId: string;
    teamName: string;
    teamCity: string;
    teamAbbreviation: string;
    teamLogoUrl?: string;
    teamPrimaryColor: string;
    teamSecondaryColor: string;
    players: SimulationPlayer[];
    starters: {
        offense: OffensiveStarters;
        defense: DefensiveStarters;
        specialTeams: SpecialTeamsStarters;
    };
}
export interface SimulationPlayer {
    id: string;
    firstName: string;
    lastName: string;
    position: string;
    overallRating: number;
    attributes: PlayerAttributes;
    fatigue: number;
    injury?: {
        type: string;
        severity: 'minor' | 'moderate' | 'severe';
        gamesOut: number;
    };
}
export interface OffensiveStarters {
    qb: string;
    rb1: string;
    rb2?: string;
    wr1: string;
    wr2: string;
    wr3?: string;
    te: string;
    lt: string;
    lg: string;
    c: string;
    rg: string;
    rt: string;
}
export interface DefensiveStarters {
    de1: string;
    de2: string;
    dt1: string;
    dt2?: string;
    olb1: string;
    olb2?: string;
    mlb: string;
    cb1: string;
    cb2: string;
    fs: string;
    ss: string;
}
export interface SpecialTeamsStarters {
    k: string;
    p: string;
    ls?: string;
    kr?: string;
    pr?: string;
}
export interface GameModifiers {
    weather: WeatherCondition;
    homeFieldAdvantage: number;
    teamMorale: {
        home: number;
        away: number;
    };
    crowdNoise: number;
}
export type WeatherCondition = {
    type: 'clear';
    temperature: number;
} | {
    type: 'rain';
    intensity: 'light' | 'moderate' | 'heavy';
    temperature: number;
} | {
    type: 'snow';
    intensity: 'light' | 'moderate' | 'heavy';
    temperature: number;
} | {
    type: 'wind';
    speed: number;
    direction: 'headwind' | 'tailwind' | 'crosswind';
} | {
    type: 'dome';
};
export interface PlayerGameStats {
    playerId: string;
    gameId: string;
    passAttempts: number;
    passCompletions: number;
    passingYards: number;
    passingTouchdowns: number;
    interceptions: number;
    sacks: number;
    rushAttempts: number;
    rushingYards: number;
    rushingTouchdowns: number;
    fumbles: number;
    fumblesLost: number;
    targets: number;
    receptions: number;
    receivingYards: number;
    receivingTouchdowns: number;
    tackles: number;
    assistedTackles: number;
    tacklesForLoss: number;
    sacksRecorded: number;
    passDeflections: number;
    interceptionsCaught: number;
    forcedFumbles: number;
    fumbleRecoveries: number;
    fieldGoalsMade: number;
    fieldGoalsAttempted: number;
    extraPointsMade: number;
    extraPointsAttempted: number;
    punts: number;
    puntYards: number;
}
export interface TeamSimulationStats {
    teamId: string;
    gameId: string;
    totalPlays: number;
    totalYards: number;
    passingYards: number;
    rushingYards: number;
    passingAttempts: number;
    passingCompletions: number;
    passingTouchdowns: number;
    rushingAttempts: number;
    rushingTouchdowns: number;
    receivingTouchdowns: number;
    firstDowns: number;
    thirdDownAttempts: number;
    thirdDownConversions: number;
    fourthDownAttempts: number;
    fourthDownConversions: number;
    redZoneAttempts: number;
    redZoneTouchdowns: number;
    redZoneFieldGoals: number;
    turnovers: number;
    penalties: number;
    penaltyYards: number;
    timeOfPossessionSeconds: number;
    sacksAllowed: number;
    sacksRecorded: number;
    punts: number;
    fieldGoalAttempts: number;
    fieldGoalsMade: number;
}
export interface SimulationEvent {
    timestamp: number;
    gameId: string;
    quarter: number;
    time: string;
    eventType: SimulationEventType;
    description: string;
    details: Record<string, unknown>;
}
export type SimulationEventType = 'game_start' | 'quarter_start' | 'quarter_end' | 'halftime' | 'play' | 'scoring' | 'turnover' | 'penalty' | 'timeout' | 'two_minute_warning' | 'challenge' | 'injury' | 'substitution' | 'game_end';
export interface SimulationConfig {
    quarterLength: number;
    playClockDuration: number;
    enableDetailedLogging: boolean;
    enableInjuries: boolean;
    enableWeatherEffects: boolean;
    skillWeight: number;
    upsetProbability: number;
    simulationSpeed: 'instant' | 'fast' | 'normal' | 'detailed';
}
export interface SimulationResult {
    gameId: string;
    homeTeamId: string;
    awayTeamId: string;
    finalScore: GameScore;
    homeTeamStats: TeamSimulationStats;
    awayTeamStats: TeamSimulationStats;
    playerStats: PlayerGameStats[];
    plays: SimulationEvent[];
    scoringPlays: SimulationEvent[];
    duration: number;
    config: SimulationConfig;
}
//# sourceMappingURL=simulation.d.ts.map