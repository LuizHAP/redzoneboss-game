import { players } from '@endzone/database/schema/players';
import { careerSeasonForTest } from '@endzone/league/testing/careerSeasonForTest';
import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPlayerStats } from './standingsController';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

let db: Database;

beforeEach(async () => {
  db = await initTestDatabase();
});

async function listed(query: Record<string, string>): Promise<string[]> {
  const json = vi.fn();
  await getPlayerStats({ query } as unknown as Request, { json } as unknown as Response);
  const body = json.mock.calls[0]![0] as { data: { players: { playerId: string }[] } };
  return body.data.players.map((player) => player.playerId);
}

describe('getPlayerStats', () => {
  // A career's offseason rookies are players rows too, and showed up among the league's players.
  it("lists the league's players, never a career's rookies", async () => {
    const career = await careerSeasonForTest(db as never);
    await db.insert(players).values({
      id: 'career-rookie',
      firstName: 'Abe',
      lastName: 'Olson',
      position: 'QB',
      teamId: null,
      number: 9,
      age: 22,
      height: 75,
      weight: 220,
      college: 'Iowa',
      overallRating: 99,
      salary: 795_000,
      contractYears: 4,
      careerId: career.id,
    });

    const ids = await listed({ position: 'QB', limit: '50' });

    expect(ids.length).toBeGreaterThan(0);
    expect(ids).not.toContain('career-rookie');
  });
});
