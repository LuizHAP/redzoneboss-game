import type { Agenda } from '@game/server/data/hub/agenda/types';

export interface AgendaShownInput {
  agenda: Agenda;
  week: number;
  readId: string;
}

export type AgendaCardProps = AgendaShownInput;

export interface AnsweredPress {
  pressId: string;
  readId: string;
}
