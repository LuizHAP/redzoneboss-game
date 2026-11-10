import { PRESS_TONES } from '@endzone/shared/types/press';
import type { PressAnswerOption, PressFacts, PressKind } from '@endzone/shared/types/press';

import { PRESS_TEXTS } from '../pressTexts/pressTexts';

export interface BuiltPressQuestion {
  question: string;
  answers: PressAnswerOption[];
}

function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

function fill(text: string, facts: PressFacts): string {
  const score = `${Math.max(facts.pointsFor, facts.pointsAgainst)}-${Math.min(facts.pointsFor, facts.pointsAgainst)}`;
  return text
    .replaceAll('{opponent}', facts.opponent)
    .replaceAll('{score}', score)
    .replaceAll('{streak}', String(Math.abs(facts.streak)));
}

export function buildPressQuestion(
  id: string,
  kind: PressKind,
  facts: PressFacts
): BuiltPressQuestion {
  const texts = PRESS_TEXTS[kind];
  return {
    question: fill(texts.questions[hash(id) % texts.questions.length]!, facts),
    answers: PRESS_TONES.map((tone) => ({ tone, text: fill(texts.answers[tone], facts) })),
  };
}
