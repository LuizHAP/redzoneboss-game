import type { BuiltNews } from '../../types';
import { MAX_RENEWAL_NEWS, RENEWAL_MIN_RATING } from '../marketNewsThresholds';
import { marketImportance, marketRating } from '../marketRating/marketRating';
import { fullName, marketRow, moreYearsPhrase, nickname } from '../marketText/marketText';
import type { MarketTeam, RenewalMove } from '../types';

export interface RenewalNewsInput {
  seasonId: string;
  moves: RenewalMove[];
  freed: ReadonlySet<string>;
  players: Map<string, string>;
  teams: Map<string, MarketTeam>;
}

export function renewalNews(input: RenewalNewsInput): BuiltNews[] {
  const ranked = input.moves
    .filter(
      (move) =>
        move.isStarter &&
        !move.retires &&
        move.contractYears === 1 &&
        !input.freed.has(move.playerId) &&
        marketRating(move.position, move.ratingAfter) >= RENEWAL_MIN_RATING
    )
    .sort(
      (a, b) =>
        marketRating(b.position, b.ratingAfter) - marketRating(a.position, a.ratingAfter) ||
        a.playerId.localeCompare(b.playerId)
    );
  const news: BuiltNews[] = [];
  for (const move of ranked) {
    const name = input.players.get(move.playerId);
    const nick = nickname(input.teams, move.teamId);
    if (name === undefined || nick === null || fullName(input.teams, move.teamId) === null)
      continue;
    news.push(
      marketRow(input.seasonId, 0, `renewal:${move.playerId}`, {
        importance: marketImportance(marketRating(move.position, move.ratingAfter)),
        title: `${nick} re-sign ${name}`,
        body: `${move.position}, ${move.ratingAfter} OVR, renewed for ${moreYearsPhrase(move.years)}.`,
        teamIds: [move.teamId],
        playerIds: [move.playerId],
      })
    );
    if (news.length === MAX_RENEWAL_NEWS) break;
  }
  return news;
}
