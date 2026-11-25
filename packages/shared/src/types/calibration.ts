import type * as constants from '../constants/nfl.constants';

/** The groups of tuning numbers the simulation reads. The rules of the sport stay in code. */
export const CALIBRATION_GROUP_KEYS = [
  'NFL_SCORING',
  'NFL_YARDAGE',
  'PASS_COMPLETION_RATES',
  'PASS_YARDAGE_RANGES',
  'RUN_YARDAGE_DISTRIBUTION',
  'BIG_PLAY_SETTINGS',
  'SCRAMBLE',
  'TWO_POINT',
  'FIELD_GOAL',
  'EXTRA_POINT',
  'PUNTING',
  'KICKOFF',
  'TURNOVER_RATES',
  'SACK_SETTINGS',
  'PLAY_TIMING',
  'RED_ZONE',
  'FUMBLES',
  'RETURN_TOUCHDOWN',
  'FOURTH_DOWN',
  'PASS_SIDE',
  'RETURN_YARDS',
] as const;

export type CalibrationGroupKey = (typeof CALIBRATION_GROUP_KEYS)[number];

type Widen<T> = T extends number
  ? number
  : T extends readonly (infer Item)[]
    ? readonly Widen<Item>[]
    : T extends object
      ? { readonly [Key in keyof T]: Widen<T[Key]> }
      : T;

/** The tuning numbers of one game: every group, as the constants have them, with plain numbers */
export type Calibration = {
  readonly [Key in CalibrationGroupKey]: Widen<(typeof constants)[Key]>;
};

export interface LoadedCalibration {
  calibration: Calibration;
  /** The groups whose stored values were missing or wrong, which play with the default */
  fellBack: CalibrationGroupKey[];
}
