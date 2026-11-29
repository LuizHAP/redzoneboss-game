import { jobItem, pressItem, renewalsItem, tradesItem } from './decisionItems';
import { draftItem, rosterCutItem } from './draftItems';
import { employedOfferItem } from './employedOfferItem';
import type { AgendaRule } from './types';
import { weekGameItem } from './weekGameItem';

export const AGENDA_RULES: readonly AgendaRule[] = [
  weekGameItem,
  pressItem,
  tradesItem,
  renewalsItem,
  draftItem,
  rosterCutItem,
  employedOfferItem,
  jobItem,
];
