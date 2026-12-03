import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, ne, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { answerEmployedOffer } from './answerEmployedOffer';
import { readTeamPlayers } from '../../../repositories/market/marketRows';
import { careerSeasonForTest } from '../../../testing/careerSeasonForTest';
import { playRegularSeasonForTest } from '../../../testing/regularSeasonForTest';
import { weekPlayerForTest } from '../../../testing/weekPlayerForTest';
import { loadHubSnapshot } from '../../hub/hubSnapshotService';
import { runOffseason } from '../../offseason/runOffseason';
import { loadRenewalsPage } from '../../renewal/loadRenewalsPage';
import { offerRenewal } from '../../renewal/offerRenewal';
import { advanceSeasonWeek } from '../../season/advanceSeasonWeek';
import { createSeasonCard } from '../../seasonCard/createSeasonCard';
import { loadJobStanding } from '../loadJobStanding';

const OWN = 'team-gb';
const FIRED = 'team-kc';
const LONG = 180_000;
let db: Database;
let careerId: string;
let seasonId: string;

const offerRow = async () => (await db.select().from(careerEmployedOffers))[0];
const careerTeam = async () =>
  (await db.select().from(careers).where(eq(careers.id, careerId)))[0]!.teamId;

async function closeRegularSeason() {
  return advanceSeasonWeek(db, { seasonId, week: 17 });
}

// The playoff games a round schedules are all final before the next close, so no game waits on a player.
async function playToTheEnd() {
  let week = 18;
  for (;;) {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 27, awayScore: 20 })
      .where(and(eq(games.seasonId, seasonId), ne(games.status, 'completed')));
    const closed = await advanceSeasonWeek(db, {
      seasonId,
      week,
      weekPlayer: weekPlayerForTest(db),
    });
    if (closed.status === 'completed') return closed;
    week = closed.currentWeek!;
  }
}

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await careerSeasonForTest(db, OWN);
  careerId = career.id;
  seasonId = career.seasonId;
  await playRegularSeasonForTest(db, seasonId, (game) => {
    if (game.homeTeamId === OWN || game.awayTeamId === FIRED) {
      return { homeScore: 30, awayScore: 0 };
    }
    if (game.awayTeamId === OWN || game.homeTeamId === FIRED) {
      return { homeScore: 0, awayScore: 30 };
    }
    return { homeScore: 17, awayScore: 17 };
  });
});

describe('an employed offer through a season', () => {
  it('waits on a Stable career when the regular season closes', async () => {
    const closed = await closeRegularSeason();

    expect(closed.blackMonday).toMatchObject({ offer: { jobScore: expect.any(Number) } });
    expect(await offerRow()).toMatchObject({ careerId, seasonId, status: 'waiting' });
  });

  it(
    'does not block the playoffs, and a waiting offer expires when the season completes',
    async () => {
      await closeRegularSeason();

      const last = await playToTheEnd();

      expect(last.offerExpired).toMatchObject({ jobScore: expect.any(Number) });
      expect(await offerRow()).toMatchObject({ status: 'expired', movedAt: null });
      expect(await careerTeam()).toBe(OWN);
    },
    LONG
  );

  it(
    'moves a career that took it when the season completes, so the renewals are the new team',
    async () => {
      await closeRegularSeason();
      const offer = (await offerRow())!;
      await answerEmployedOffer(db, careerId, offer.id, 'accept');
      const [kept] = await readTeamPlayers(db, careerId, offer.teamId);
      await db
        .update(careerPlayers)
        .set({ contractYears: 1 })
        .where(
          and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, kept!.playerId))
        );

      const last = await playToTheEnd();

      expect(last.offerExpired).toBeNull();
      expect(await careerTeam()).toBe(offer.teamId);
      const scope = { careerId, teamId: await careerTeam(), seasonId };
      const renewals = await loadRenewalsPage(db, scope);
      expect(renewals?.window).toBe('open');
      expect(renewals?.rows.map((row) => row.playerId)).toContain(kept!.playerId);
    },
    LONG
  );

  it(
    'keeps the new team players the player renewed through the decided offseason, at 50 on every meter',
    async () => {
      await closeRegularSeason();
      const offer = (await offerRow())!;
      await answerEmployedOffer(db, careerId, offer.id, 'accept');
      // A player turning 30 or more may retire in the offseason, and a weak one may be cut to the
      // practice squad, renewed or not: the best young active player stays on the roster.
      const kept = (await readTeamPlayers(db, careerId, offer.teamId))
        .filter((p) => p.age < 29 && p.status === 'active')
        .sort((a, b) => b.overall - a.overall)[0];
      await db
        .update(careerPlayers)
        .set({ contractYears: 1 })
        .where(
          and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, kept!.playerId))
        );
      await playToTheEnd();
      await db.execute(sql`update league_rules set salary_cap = salary_cap * 3`);
      const scope = { careerId, teamId: offer.teamId, seasonId };
      const [row] = (await loadRenewalsPage(db, scope))!.rows.filter(
        (r) => r.playerId === kept!.playerId
      );
      await offerRenewal(db, scope, {
        playerId: kept!.playerId,
        salary: Math.ceil(row!.askSalary * 1.3),
        years: row!.askYears,
      });

      const next = await runOffseason(db, careerId, seasonId, { coachRenewals: 'decided' });

      const [after] = (await readTeamPlayers(db, careerId, offer.teamId)).filter(
        (p) => p.playerId === kept!.playerId
      );
      expect(after).toMatchObject({ status: 'active' });
      expect(await careerTeam()).toBe(offer.teamId);
      expect(
        await loadJobStanding(db, careerId, next.seasonId, offer.teamId, {
          wins: 0,
          losses: 0,
          ties: 0,
        })
      ).toMatchObject({ owner: 50, fans: 50, lockerRoom: 50 });
    },
    LONG
  );

  it(
    'keeps the honors and the card of the completed season on the team that played it',
    async () => {
      await closeRegularSeason();
      const offer = (await offerRow())!;
      await answerEmployedOffer(db, careerId, offer.id, 'accept');
      await playToTheEnd();
      const own = async (team: string) =>
        (
          await db
            .select()
            .from(teamStats)
            .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, team)))
        )[0]!;
      await db
        .update(teamStats)
        .set({ playoffFinish: 'wild_card' })
        .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, offer.teamId)));
      const hub = await loadHubSnapshot(db, offer.teamId, seasonId);
      const [user] = await db.select().from(careers).where(eq(careers.id, careerId));
      const { card } = await createSeasonCard(db, {
        userId: user!.userId!,
        username: 'coach',
        careerId,
        seasonId,
        teamId: offer.teamId,
      });

      expect(hub?.team.id).toBe(offer.teamId);
      const played = await own(OWN);
      expect(played.playoffFinish).not.toBe('wild_card');
      expect(hub?.seasonResult?.teamFinish).toBe(played.playoffFinish ?? 'missed');
      expect(card).toMatchObject({ finish: played.playoffFinish ?? 'missed', wins: played.wins });
    },
    LONG
  );
});
