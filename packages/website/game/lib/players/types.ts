export type PlayerPageSource = 'news' | 'standings' | 'direct';

export interface PlayerPageOrigin {
  source: PlayerPageSource;
  backLink: { href: string; label: string };
}

export type PlayerPageQuery = Record<string, string | string[] | undefined>;
