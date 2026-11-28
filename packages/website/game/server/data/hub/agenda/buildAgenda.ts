import { AGENDA_RULES } from './agendaRules';
import type { Agenda, AgendaItem, AgendaRule, AgendaSource } from './types';

export const AGENDA_LIMIT = 5;

export function buildAgenda(
  source: AgendaSource,
  rules: readonly AgendaRule[] = AGENDA_RULES
): Agenda {
  const pending = rules
    .map((rule) => rule(source))
    .filter((item): item is AgendaItem => item !== null);
  return { items: pending.slice(0, AGENDA_LIMIT), pendingCount: pending.length };
}
