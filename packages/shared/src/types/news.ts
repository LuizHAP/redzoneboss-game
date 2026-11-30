import type { HubTeamSummary } from './hub';

export const NEWS_TYPES = [
  'result',
  'performance',
  'record',
  'playoffs',
  'market',
  'coaching',
  'injury',
] as const;
export type NewsType = (typeof NEWS_TYPES)[number];

export type NewsImportance = 1 | 2 | 3;

export interface NewsItem {
  id: string;
  week: number;
  type: NewsType;
  importance: NewsImportance;
  title: string;
  body: string;
  teamIds: string[];
  playerIds: string[];
}

export interface NewsPlayer {
  id: string;
  name: string;
}

/** An item as the Central and the news page draw it */
export interface HubNewsItem extends NewsItem {
  /** The career's own team is one of the teams the item is about */
  yours: boolean;
  teams: HubTeamSummary[];
  /** The players the item names, read where a page links them */
  players?: NewsPlayer[];
}

export interface NewsPage {
  items: HubNewsItem[];
  page: number;
  hasMore: boolean;
  type: NewsType | null;
}
