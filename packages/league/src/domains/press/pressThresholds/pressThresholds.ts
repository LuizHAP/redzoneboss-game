import type { JobTrust } from '@endzone/shared/types/job';
import type { PressKind, PressTone } from '@endzone/shared/types/press';

export const PRESS = {
  BLOWOUT_MARGIN: 21,
  STREAK_LENGTH: 3,
  /** Answers looked at to see whether a tone is being repeated */
  RECENT_ANSWERS: 3,
} as const;

/** The share of an effect kept when 0, 1, 2 or 3 of the latest answers used the same tone */
export const REPEAT_FACTORS = [1, 0.6, 0.3, 0.2] as const;

const t = (owner: number, fans: number, lockerRoom: number): JobTrust => ({
  owner,
  fans,
  lockerRoom,
});

// First guesses, tuned by playing. Each tone has the largest total in at least one kind.
export const TONE_EFFECTS: Record<PressKind, Record<PressTone, JobTrust>> = {
  first_game: {
    confident: t(1, 3, 1),
    humble: t(2, 1, 1),
    demanding: t(1, -1, 2),
    evasive: t(0, 0, 0),
  },
  after_win: {
    confident: t(0, 3, 1),
    humble: t(1, 2, 2),
    demanding: t(2, -1, -2),
    evasive: t(0, 0, 0),
  },
  after_loss: {
    confident: t(-2, -2, 2),
    humble: t(2, 1, -1),
    demanding: t(3, -1, -3),
    evasive: t(1, -1, 0),
  },
  blowout_win: {
    confident: t(1, 2, 2),
    humble: t(1, 2, 1),
    demanding: t(2, -1, -1),
    evasive: t(0, -1, 0),
  },
  blowout_loss: {
    confident: t(-3, -3, 1),
    humble: t(1, 1, -3),
    demanding: t(2, -2, -4),
    evasive: t(0, 0, 0),
  },
  win_streak: {
    confident: t(1, 3, 2),
    humble: t(2, 1, 1),
    demanding: t(3, 0, -1),
    evasive: t(0, -1, 0),
  },
  loss_streak: {
    confident: t(-3, -1, 2),
    humble: t(1, 1, -2),
    demanding: t(3, 0, -1),
    evasive: t(-1, -1, -1),
  },
};
