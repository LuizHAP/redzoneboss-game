import type { JobTrust } from '@endzone/shared/types/job';
import type { PressKind, PressTone } from '@endzone/shared/types/press';

import { PRESS, REPEAT_FACTORS, TONE_EFFECTS } from '../pressThresholds/pressThresholds';

export interface PressEffect {
  effect: JobTrust;
  repeats: number;
  factor: number;
}

/** `recentTones` are the latest answers, the newest first */
export function repeatsOf(tone: PressTone, recentTones: PressTone[]): number {
  return recentTones.slice(0, PRESS.RECENT_ANSWERS).filter((recent) => recent === tone).length;
}

export function pressEffect(
  kind: PressKind,
  tone: PressTone,
  recentTones: PressTone[]
): PressEffect {
  const repeats = repeatsOf(tone, recentTones);
  const factor = REPEAT_FACTORS[repeats] ?? REPEAT_FACTORS[REPEAT_FACTORS.length - 1]!;
  const full = TONE_EFFECTS[kind][tone];
  const scale = (value: number) => (value === 0 ? 0 : Math.round(value * factor));
  return {
    effect: {
      owner: scale(full.owner),
      fans: scale(full.fans),
      lockerRoom: scale(full.lockerRoom),
    },
    repeats,
    factor,
  };
}
