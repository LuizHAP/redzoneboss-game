export type PlayoffRound = 'wild_card' | 'divisional' | 'conference' | 'super_bowl';

// The round a team lost in, or champion.
export type PlayoffFinish = PlayoffRound | 'champion';

export type SeasonTransition = 'playoffs_started' | 'round_scheduled' | 'season_completed' | null;
