import type { JobTrust } from './job';

export const PRESS_TONES = ['confident', 'humble', 'demanding', 'evasive'] as const;
export type PressTone = (typeof PRESS_TONES)[number];

export const PRESS_KINDS = [
  'first_game',
  'after_win',
  'after_loss',
  'blowout_win',
  'blowout_loss',
  'win_streak',
  'loss_streak',
] as const;
export type PressKind = (typeof PRESS_KINDS)[number];

export const PRESS_STATUSES = ['pending', 'answered', 'expired'] as const;
export type PressStatus = (typeof PRESS_STATUSES)[number];

/** What the question's text names about the game it follows */
export interface PressFacts {
  opponent: string;
  pointsFor: number;
  pointsAgainst: number;
  home: boolean;
  streak: number;
}

export interface PressAnswerOption {
  tone: PressTone;
  text: string;
}

export interface PressAnswered {
  tone: PressTone;
  text: string;
  effect: JobTrust;
  /** How many of the latest three answers used this tone before it */
  repeats: number;
  /** Share of the full effect that was kept, from 0 to 1 */
  factor: number;
}

export interface PressView {
  id: string;
  status: 'pending' | 'answered';
  kind: PressKind;
  week: number;
  question: string;
  /** Four answers, one of each tone, in a fixed order */
  answers: PressAnswerOption[];
  answered: PressAnswered | null;
}
