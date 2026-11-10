import type { PressKind, PressTone } from '@endzone/shared/types/press';

export const KIND_LABELS: Record<PressKind, string> = {
  first_game: 'Before the first game',
  after_win: 'After a win',
  after_loss: 'After a loss',
  blowout_win: 'After a blowout win',
  blowout_loss: 'After a blowout loss',
  win_streak: 'On a winning streak',
  loss_streak: 'On a losing streak',
};

export const TONE_LABELS: Record<PressTone, string> = {
  confident: 'Confident',
  humble: 'Humble',
  demanding: 'Demanding',
  evasive: 'Evasive',
};

export function weekLabel(week: number): string {
  return week === 0 ? 'Before Week 1' : `After Week ${week}`;
}
