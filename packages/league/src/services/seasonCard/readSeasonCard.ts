import type { SeasonCard } from '@endzone/database/schema/seasonCards';
import type { Database } from '@endzone/database/types';

import type { SeasonCardRow } from './types';
import {
  selectSeasonCardByCareerSeason,
  selectSeasonCardById,
} from '../../repositories/seasonCard/seasonCardRows';

export function toSeasonCardRow(row: SeasonCard): SeasonCardRow {
  return {
    id: row.id,
    userId: row.userId,
    careerId: row.careerId,
    seasonId: row.seasonId,
    createdAt: row.createdAt,
    username: row.username,
    year: row.year,
    wins: row.wins,
    losses: row.losses,
    ties: row.ties,
    pointsFor: row.pointsFor,
    pointsAgainst: row.pointsAgainst,
    finish: row.finish,
    city: row.city,
    rankingPosition: row.rankingPosition,
  };
}

export async function readSeasonCard(db: Database, cardId: string): Promise<SeasonCardRow | null> {
  const row = await selectSeasonCardById(db, cardId);
  return row ? toSeasonCardRow(row) : null;
}

export async function readCareerSeasonCard(
  db: Database,
  careerId: string,
  seasonId: string
): Promise<SeasonCardRow | null> {
  const row = await selectSeasonCardByCareerSeason(db, careerId, seasonId);
  return row ? toSeasonCardRow(row) : null;
}
