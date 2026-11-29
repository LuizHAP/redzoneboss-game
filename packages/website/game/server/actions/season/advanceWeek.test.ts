import { careerEmployedOffers } from '@endzone/database/schema/careerEmployedOffers';
import { careerPressQuestions } from '@endzone/database/schema/careerPress';
import { careers } from '@endzone/database/schema/careers';
import { coachFirings } from '@endzone/database/schema/coachFirings';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, lte, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { advanceWeek } from './advanceWeek';
import { answerPress } from '../answerPress';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { loseEveryGameForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

describe('advancing the week', () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  const weekOf = async (seasonId: string) =>
    (await db.select().from(seasons).where(eq(seasons.id, seasonId)))[0]!.currentWeek;

  it('refuses while a game of the week is not over, saying how many', async () => {
    const result = await advanceWeek({ week: 1 });

    expect(result).toEqual({
      ok: false,
      error: 'not_allowed',
      message: expect.stringMatching(/^Cannot advance past week 1: 16 game\(s\)/),
    });
    expect(await weekOf(player.career.seasonId)).toBe(1);
    expect(serverEventsForTest('week_advanced')).toEqual([]);
  });

  it("moves the career's season to the next week once every game of it is over, and no other", async () => {
    const other = await careerForTest(db, player.teamId);
    for (const seasonId of [player.career.seasonId, other.seasonId]) {
      await db
        .update(games)
        .set({ status: 'completed' })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    }

    expect(await advanceWeek({ week: 1 })).toEqual({
      ok: true,
      data: { currentWeek: 2, transition: null },
    });
    expect(await weekOf(player.career.seasonId)).toBe(2);
    expect(await weekOf(other.seasonId)).toBe(1);
    expect(await weekOf('season-2026')).toBe(1);
    expect(serverEventsForTest('week_advanced')).toEqual([
      {
        person: player,
        event: 'week_advanced',
        properties: { week: 2, via: 'card', playoff: false, out_of_playoffs: false },
      },
    ]);
  });

  it('says how the week was advanced', async () => {
    await db
      .update(games)
      .set({ status: 'completed' })
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));

    await advanceWeek({ week: 1, via: 'simulate_rest' });

    expect(serverEventsForTest('week_advanced')).toEqual([
      {
        person: player,
        event: 'week_advanced',
        properties: { week: 2, via: 'simulate_rest', playoff: false, out_of_playoffs: false },
      },
    ]);
  });

  it("plays a playoff round's games itself, with the seeded week player", async () => {
    const seasonId = player.career.seasonId;
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, seasonId));
    await advanceWeek({ week: 17 });
    const own = or(eq(games.homeTeamId, player.teamId), eq(games.awayTeamId, player.teamId));
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 18), own));

    expect(await advanceWeek({ week: 18 })).toMatchObject({ ok: true, data: { currentWeek: 19 } });
    expect(serverEventsForTest('week_advanced').at(-1)).toMatchObject({
      properties: { week: 19, via: 'card', playoff: true },
    });
    const round = await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 18)));
    expect(round.every((game) => game.status === 'completed')).toBe(true);
    expect(round.every((game) => game.homeScore !== game.awayScore)).toBe(true);
  }, 120_000);

  it.each([
    ['still alive', 'homeTeamId', false],
    ['knocked out', 'awayTeamId', true],
  ] as const)(
    'tells a playoff advance by a team %s apart',
    async (_, side, out) => {
      const seasonId = player.career.seasonId;
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 20, awayScore: 10 })
        .where(eq(games.seasonId, seasonId));
      await advanceWeek({ week: 17 });
      const wildCard = and(eq(games.seasonId, seasonId), eq(games.week, 18));
      const [game] = await db.select().from(games).where(wildCard).limit(1);
      await db.update(careers).set({ teamId: game![side] }).where(eq(careers.id, player.career.id));
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 27, awayScore: 20 })
        .where(wildCard);

      await advanceWeek({ week: 18 });

      expect(serverEventsForTest('week_advanced').at(-1)).toMatchObject({
        properties: { week: 19, via: 'card', playoff: true, out_of_playoffs: out },
      });
    },
    120_000
  );

  it('counts the dismissal the closing week decided, once, and refuses every action after it', async () => {
    await loseEveryGameForTest(db, player);

    let week = 1;
    while (serverEventsForTest('coach_dismissed').length === 0 && week <= 16) {
      expect(await advanceWeek({ week })).toMatchObject({ ok: true });
      week += 1;
    }

    expect(serverEventsForTest('coach_dismissed')).toEqual([
      {
        person: expect.objectContaining({ authUserId: player.authUserId }),
        event: 'coach_dismissed',
        properties: {
          reason: 'losing_streak',
          week: expect.any(Number),
          job_score: expect.any(Number),
          goal: expect.any(String),
        },
      },
    ]);
    expect(await advanceWeek({ week })).toMatchObject({ ok: false, error: 'career_dismissed' });
  }, 120_000);

  describe('the Black Monday of the league', () => {
    async function playRegularSeason(loser: string | null) {
      const regular = and(eq(games.seasonId, player.career.seasonId), lte(games.week, 16));
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 17, awayScore: 17 })
        .where(regular);
      if (loser === null) return;
      await db
        .update(games)
        .set({ homeScore: 0, awayScore: 30 })
        .where(and(regular, eq(games.homeTeamId, loser)));
      await db
        .update(games)
        .set({ homeScore: 30, awayScore: 0 })
        .where(and(regular, eq(games.awayTeamId, loser)));
    }

    const firedRows = () =>
      db.select().from(coachFirings).where(eq(coachFirings.seasonId, player.career.seasonId));

    it('sends the firings once, with how many were for the owner, when the regular season closes', async () => {
      await playRegularSeason(player.teamId === 'team-kc' ? 'team-nep' : 'team-kc');

      await advanceWeek({ week: 17 });

      const rows = await firedRows();
      expect(rows.length).toBeGreaterThan(0);
      expect(serverEventsForTest('league_coaches_fired')).toEqual([
        {
          person: player,
          event: 'league_coaches_fired',
          properties: {
            firings: rows.length,
            for_owner_trust: rows.filter((row) => row.reason === 'owner').length,
          },
        },
      ]);
    });

    it('sends nothing when no AI team was fired', async () => {
      await playRegularSeason(null);

      await advanceWeek({ week: 17 });

      expect(serverEventsForTest('league_coaches_fired')).toEqual([]);
    });

    it('sends nothing for a repeat close of the week', async () => {
      await playRegularSeason(player.teamId === 'team-kc' ? 'team-nep' : 'team-kc');
      await advanceWeek({ week: 17 });

      await advanceWeek({ week: 17 });

      expect(serverEventsForTest('league_coaches_fired')).toHaveLength(1);
    });

    async function playThroughTheSuperBowl() {
      const { seasonId } = player.career;
      await advanceWeek({ week: 17 });
      for (const week of [18, 19, 20, 21]) {
        await db
          .update(games)
          .set({ status: 'completed', homeScore: 27, awayScore: 20 })
          .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
        await advanceWeek({ week });
      }
    }

    const offerRow = async () => (await db.select().from(careerEmployedOffers))[0]!;
    const offerEvents = () => serverEventsForTest('employed_offer_made');

    it('sends the offer made to a stable career, with the strength gap and the job score', async () => {
      await playRegularSeason(player.teamId === 'team-kc' ? 'team-nep' : 'team-kc');

      await advanceWeek({ week: 17 });

      const offer = await offerRow();
      expect(offerEvents()).toEqual([
        {
          person: player,
          event: 'employed_offer_made',
          properties: {
            rank_gap: offer.ownStrengthRank - offer.strengthRank,
            job_score: offer.jobScore,
          },
        },
      ]);
    });

    it('sends expired when the season completes with the offer waiting', async () => {
      await playRegularSeason(player.teamId === 'team-kc' ? 'team-nep' : 'team-kc');
      await playThroughTheSuperBowl();

      const offer = await offerRow();
      expect(offer.status).toBe('expired');
      expect(serverEventsForTest('employed_offer_answered')).toEqual([
        {
          person: player,
          event: 'employed_offer_answered',
          properties: { answer: 'expired', rank_gap: offer.ownStrengthRank - offer.strengthRank },
        },
      ]);
    });

    it('sends no expiry for an offer that was taken', async () => {
      await playRegularSeason(player.teamId === 'team-kc' ? 'team-nep' : 'team-kc');
      await advanceWeek({ week: 17 });
      await db.update(careerEmployedOffers).set({ status: 'taken' });
      for (const week of [18, 19, 20, 21]) {
        await db
          .update(games)
          .set({ status: 'completed', homeScore: 27, awayScore: 20 })
          .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, week)));
        await advanceWeek({ week });
      }

      expect(serverEventsForTest('employed_offer_answered')).toEqual([]);
    });

    it('sends nothing for any other week', async () => {
      await playRegularSeason(null);

      await advanceWeek({ week: 16 });

      expect(serverEventsForTest('league_coaches_fired')).toEqual([]);
    });
  });

  it('sends no dismissal for a coach who keeps the job', async () => {
    await db
      .update(games)
      .set({ status: 'completed' })
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));

    await advanceWeek({ week: 1 });

    expect(serverEventsForTest('coach_dismissed')).toEqual([]);
  });

  it('counts the press question left unanswered when the next game is played, once', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));

    await advanceWeek({ week: 1 });

    expect(serverEventsForTest('press_question_expired')).toEqual([
      {
        person: player,
        event: 'press_question_expired',
        properties: { kind: 'first_game' },
      },
    ]);
  });

  it('counts no expired press question when it was answered before the game', async () => {
    const [question] = await db
      .select()
      .from(careerPressQuestions)
      .where(eq(careerPressQuestions.careerId, player.career.id));
    await answerPress({ questionId: question!.id, tone: 'humble' });
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(and(eq(games.seasonId, player.career.seasonId), eq(games.week, 1)));

    await advanceWeek({ week: 1 });

    expect(serverEventsForTest('press_question_expired')).toEqual([]);
  });

  it('refuses a week that is not a week', async () => {
    expect(await advanceWeek({ week: 0 })).toMatchObject({ ok: false, error: 'invalid_input' });
  });

  it('starts the playoffs when the last regular-season week closes', async () => {
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, player.career.seasonId));

    expect(await advanceWeek({ week: 17 })).toEqual({
      ok: true,
      data: { currentWeek: 18, transition: 'playoffs_started' },
    });
    expect(serverEventsForTest('playoffs_started')).toEqual([
      {
        person: player,
        event: 'playoffs_started',
        properties: {
          year: 2026,
          seed: expect.toSatisfy((seed) => seed === null || (seed >= 1 && seed <= 7)),
        },
      },
    ]);
    expect(serverEventsForTest('season_completed')).toEqual([]);
  });

  it('sends the champion and the team finish when the Super Bowl ends the season', async () => {
    const seasonId = player.career.seasonId;
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 20, awayScore: 10 })
      .where(eq(games.seasonId, seasonId));
    await advanceWeek({ week: 17 });
    for (const week of [18, 19, 20, 21]) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 27, awayScore: 20 })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, week)));
      await advanceWeek({ week });
    }

    expect(serverEventsForTest('season_completed')).toEqual([
      {
        person: player,
        event: 'season_completed',
        properties: {
          year: 2026,
          champion_team: expect.stringMatching(/^[A-Z]{2,3}$/),
          finish: expect.stringMatching(
            /^(champion|super_bowl|conference|divisional|wild_card|missed)$/
          ),
        },
      },
    ]);
  });

  it('refuses a season that is over', async () => {
    await db
      .update(seasons)
      .set({ status: 'completed' })
      .where(eq(seasons.id, player.career.seasonId));

    expect(await advanceWeek({ week: 22 })).toMatchObject({ ok: false, error: 'not_allowed' });
  });
});
