import type { PlayoffFinish } from './season';

export type SeasonCardFinish = PlayoffFinish | 'missed';
export type SeasonCardFormat = 'square' | 'story';

export interface SeasonCardFacts {
  username: string;
  year: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  finish: SeasonCardFinish;
  city: string;
  rankingPosition: number | null;
}

export interface SeasonCardLine {
  text: string;
  /** True when the image draws the line in capitals. */
  uppercase: boolean;
}

export interface SeasonCardText {
  wordmark: [SeasonCardLine, SeasonCardLine];
  season: SeasonCardLine;
  city: SeasonCardLine;
  coach: SeasonCardLine;
  result: SeasonCardLine;
  recordLabel: SeasonCardLine;
  record: SeasonCardLine;
  pointsLabel: SeasonCardLine;
  pointsFor: SeasonCardLine;
  pointsForLabel: SeasonCardLine;
  pointsAgainst: SeasonCardLine;
  pointsAgainstLabel: SeasonCardLine;
  ranking: SeasonCardLine | null;
  footer: SeasonCardLine;
  site: SeasonCardLine;
  headline: string;
  metaTitle: string;
  metaDescription: string;
}
