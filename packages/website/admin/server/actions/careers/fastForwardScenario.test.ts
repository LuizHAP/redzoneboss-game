import { admins } from '@endzone/database/schema/admins';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { startCareer } from '@endzone/league/services/career/startCareer';
import type { ActiveCareer } from '@endzone/league/services/career/types';
import { readMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import type { ScenarioStep } from '@endzone/league/services/fastForward/scenario/scenarioStep/types';
import type { FastForwardScenario } from '@endzone/league/services/fastForward/types';
import { startPlayoffs } from '@endzone/league/services/season/stages/startPlayoffs';
import { recordsForTest } from '@endzone/league/testing/careerSeasonForTest';
import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { cancelFastForward } from './cancelFastForward';
import { fastForwardStep } from './fastForwardStep';
import { startFastForward } from './startFastForward';

import { adminForTest } from '@admin/server/testing/adminForTest';
import type { TeamPlayer } from '@game/server/session/types';
import { dismissCareerForTest } from '@game/server/testing/dismissCareerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const steering = vi.hoisted(() => ({
  perCall: 10,
  perGame: 40,
  answers: [] as boolean[],
  never: false,
}));
vi.mock('@endzone/league/services/fastForward/scenario/scenarioAttempts', () => ({
  get MAX_ATTEMPTS_PER_GAME() {
    return steering.perGame;
  },
  get ATTEMPTS_PER_CALL() {
    return steering.perCall;
  },
  ATTEMPT_TIME_BUDGET_MS: 60_000,
}));
vi.mock('@endzone/league/services/fastForward/scenario/needMet/needMet', async () => {
  const actual = await vi.importActual<
    typeof import('@endzone/league/services/fastForward/scenario/needMet/needMet')
  >('@endzone/league/services/fastForward/scenario/needMet/needMet');
  return {
    needMet: (...args: Parameters<typeof actual.needMet>) => {
      if (steering.never) return Promise.resolve(false);
      const next = steering.answers.shift();
      return next === undefined ? actual.needMet(...args) : Promise.resolve(next);
    },
  };
});
const nextStep = vi.hoisted(() => ({ step: null as ScenarioStep | null }));
vi.mock('@endzone/league/services/fastForward/scenario/scenarioStep/scenarioStep', async () => {
  const actual = await vi.importActual<
    typeof import('@endzone/league/services/fastForward/scenario/scenarioStep/scenarioStep')
  >('@endzone/league/services/fastForward/scenario/scenarioStep/scenarioStep');
  return {
    scenarioStep: (...args: Parameters<typeof actual.scenarioStep>) => {
      const step = nextStep.step;
      nextStep.step = null;
      return step === null ? actual.scenarioStep(...args) : Promise.resolve(step);
    },
  };
});

const ADMIN = '7a1c2b3a-0000-4000-8000-0000001160a1';
const OTHER_ADMIN = '7a1c2b3a-0000-4000-8000-0000001160a2';
const PLAYER = '7a1c2b3a-0000-4000-8000-0000001160b1';
const LONG = 180_000;
const ELIMINATED_WILD_CARD: FastForwardScenario = { kind: 'eliminated', round: 'wild_card' };

let db: Database;
let own: ActiveCareer;
let theirs: ActiveCareer;

beforeEach(async () => {
  db = await openServerTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  Object.assign(steering, { perCall: 10, perGame: 40, answers: [], never: false });
  nextStep.step = null;
  await adminForTest(db, ADMIN);
  await adminForTest(db, OTHER_ADMIN);
  await signUpForTest(db, PLAYER, 'team-buf');
  await startCareer(db, ADMIN, 'team-kc');
  own = (await readActiveCareer(db, ADMIN))!;
  theirs = (await readActiveCareer(db, PLAYER))!;
  signInForTest(ADMIN);
});

const runEvents = () =>
  serverEventsForTest('admin_career_fast_forwarded').map((one) => one.properties);

const scenarioTarget = (scenario: FastForwardScenario) => ({ kind: 'scenario', scenario }) as const;

async function teamGameOf(week: number, teamId = 'team-kc') {
  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, own.seasonId),
        eq(games.week, week),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    );
  return game!;
}

// The career's season at its Wild Card round, with the career on the AFC team of that seed.
async function atWildCard(seed: number | null): Promise<string> {
  await recordsForTest(db, own.seasonId);
  await startPlayoffs(db, own.seasonId);
  const [row] = await db
    .select({ teamId: teamStats.teamId })
    .from(teamStats)
    .innerJoin(teams, eq(teams.id, teamStats.teamId))
    .where(
      and(
        eq(teamStats.seasonId, own.seasonId),
        eq(teams.conference, 'AFC'),
        seed === null ? isNull(teamStats.playoffSeed) : eq(teamStats.playoffSeed, seed)
      )
    )
    .limit(1);
  await db.update(careers).set({ teamId: row!.teamId }).where(eq(careers.id, own.id));
  return row!.teamId;
}

function scenarioStepFor(outcome: ScenarioStep['outcome']): ScenarioStep {
  return {
    step: {
      closed: { kind: 'week', week: 1, team: { kind: 'bye' } },
      position: { seasonId: own.seasonId, year: 2026, week: 2, totalWeeks: 18, stage: 'regular' },
      ms: 1,
      dismissal: outcome.kind === 'reached' ? 'losing_streak' : null,
    },
    progress: { steeredGames: 0, attempts: 1 },
    outcome,
  };
}

describe('starting a scenario run', () => {
  it('keeps the scenario in the mark of an admin career', async () => {
    const started = await startFastForward({
      careerId: own.id,
      target: scenarioTarget(ELIMINATED_WILD_CARD),
    });

    expect(started).toMatchObject({ ok: true, data: { week: 1 } });
    const mark = await readMark(db, own.id);
    expect(mark?.target).toEqual(scenarioTarget(ELIMINATED_WILD_CARD));
    expect(mark?.steering).toBeUndefined();
  });

  it("refuses a scenario on a player's career, even with the owner confirmed", async () => {
    const target = scenarioTarget({ kind: 'champion' });
    const refusal = {
      ok: false,
      error: 'not_allowed',
      message: 'Cenários só rodam em carreiras de teste, de contas admin.',
    };

    expect(await startFastForward({ careerId: theirs.id, target })).toEqual(refusal);
    expect(
      await startFastForward({ careerId: theirs.id, target, confirmOwner: 'whoever' })
    ).toEqual(refusal);
    expect(await readMark(db, theirs.id)).toBeNull();
  });
});

describe('a scenario step', () => {
  it(
    'runs a career at the Wild Card to out in the Wild Card, and records the run',
    async () => {
      const teamId = await atWildCard(3);
      await startFastForward({ careerId: own.id, target: scenarioTarget(ELIMINATED_WILD_CARD) });

      let last = await fastForwardStep({ careerId: own.id });
      for (let n = 0; n < 5 && last.ok && !last.data.done; n++) {
        last = await fastForwardStep({ careerId: own.id });
      }

      expect(last).toMatchObject({ ok: true, data: { done: true } });
      const steeredGames = last.ok ? last.data.steeredGames : undefined;
      expect([0, 1]).toContain(steeredGames);
      expect(await readMark(db, own.id)).toBeNull();
      const [lost] = await db
        .select({ finish: teamStats.playoffFinish })
        .from(teamStats)
        .where(and(eq(teamStats.seasonId, own.seasonId), eq(teamStats.teamId, teamId)));
      expect(lost?.finish).toBe('wild_card');
      expect(runEvents()).toEqual([
        expect.objectContaining({
          target: 'scenario',
          target_week: null,
          scenario: 'eliminated_wild_card',
          steered_games: steeredGames,
          attempts: expect.any(Number) as number,
          outcome: 'reached',
        }),
      ]);
    },
    LONG
  );

  it(
    'leaves the week open when the attempts of a call run out, and keeps the game in the next call',
    async () => {
      steering.perCall = 1;
      steering.answers = [false, true];
      await startFastForward({ careerId: own.id, target: scenarioTarget(ELIMINATED_WILD_CARD) });
      const before = (await readMark(db, own.id))!.touchedAt;

      const pending = await fastForwardStep({ careerId: own.id });

      expect(pending).toMatchObject({
        ok: true,
        data: { closed: { kind: 'pending', week: 1 }, done: false },
      });
      const game = await teamGameOf(1);
      expect(game.status).toBe('in_progress');
      const mark = await readMark(db, own.id);
      expect(mark?.steering).toEqual({ gameId: game.id, tried: 1 });
      expect(mark?.attempts).toBe(1);
      expect(mark!.touchedAt >= before).toBe(true);

      const kept = await fastForwardStep({ careerId: own.id });

      expect(kept).toMatchObject({
        ok: true,
        data: { closed: { kind: 'week', week: 1, team: { kind: 'played', steered: true } } },
      });
      expect((await teamGameOf(1)).status).toBe('completed');
      expect(await readMark(db, own.id)).toMatchObject({ steeredGames: 1, attempts: 2 });
      expect((await readMark(db, own.id))?.steering).toBeUndefined();
    },
    LONG
  );

  it(
    "plays out the team's game when a run is cancelled in the middle of its attempts",
    async () => {
      steering.perCall = 1;
      steering.answers = [false];
      await startFastForward({ careerId: own.id, target: scenarioTarget(ELIMINATED_WILD_CARD) });
      await fastForwardStep({ careerId: own.id });

      expect(await cancelFastForward({ careerId: own.id })).toMatchObject({ ok: true });

      expect((await teamGameOf(1)).status).toBe('completed');
      expect(await readMark(db, own.id)).toBeNull();
      expect(runEvents()).toEqual([
        expect.objectContaining({ outcome: 'cancelled', scenario: 'eliminated_wild_card' }),
      ]);
    },
    LONG
  );

  it(
    'finishes the game a lapsed run left in progress when a new run starts',
    async () => {
      steering.perCall = 1;
      steering.answers = [false];
      await startFastForward({ careerId: own.id, target: scenarioTarget(ELIMINATED_WILD_CARD) });
      await fastForwardStep({ careerId: own.id });
      expect((await teamGameOf(1)).status).toBe('in_progress');
      const stale = new Date(Date.now() - 4 * 60_000).toISOString();
      await db
        .update(careers)
        .set({ fastForward: { ...(await readMark(db, own.id))!, touchedAt: stale } })
        .where(eq(careers.id, own.id));

      const started = await startFastForward({
        careerId: own.id,
        target: scenarioTarget({ kind: 'champion' }),
      });

      expect(started).toMatchObject({ ok: true, data: { week: 1 } });
      expect((await teamGameOf(1)).status).toBe('completed');
      expect((await readMark(db, own.id))?.target).toEqual(scenarioTarget({ kind: 'champion' }));
    },
    LONG
  );

  it('stops steering once the career owner is no longer an admin', async () => {
    await startCareer(db, OTHER_ADMIN, 'team-buf');
    const other = (await readActiveCareer(db, OTHER_ADMIN))!;
    await startFastForward({ careerId: other.id, target: scenarioTarget({ kind: 'champion' }) });
    await db.delete(admins).where(eq(admins.userId, OTHER_ADMIN));

    expect(await fastForwardStep({ careerId: other.id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Cenários só rodam em carreiras de teste, de contas admin.',
    });
    expect(await readMark(db, other.id)).toBeNull();
  });

  it(
    'loses the team game of a "fired" step',
    async () => {
      await startFastForward({ careerId: own.id, target: scenarioTarget({ kind: 'fired' }) });

      const step = await fastForwardStep({ careerId: own.id });

      expect(step).toMatchObject({ ok: true, data: { closed: { kind: 'week', week: 1 } } });
      const team = step.ok && step.data.closed.kind === 'week' ? step.data.closed.team : null;
      expect(team?.kind === 'played' && team.teamScore < team.opponentScore).toBe(true);
      expect((await teamGameOf(1)).status).toBe('completed');
    },
    LONG
  );

  it('ends a "fired" run at the dismissal and records it', async () => {
    await startFastForward({ careerId: own.id, target: scenarioTarget({ kind: 'fired' }) });
    nextStep.step = scenarioStepFor({ kind: 'reached' });

    expect(await fastForwardStep({ careerId: own.id })).toMatchObject({
      ok: true,
      data: { done: true, steeredGames: 0 },
    });
    expect(await readMark(db, own.id)).toBeNull();
    expect(runEvents()).toEqual([
      expect.objectContaining({ scenario: 'fired', outcome: 'reached', attempts: 1 }),
    ]);
  });
});

async function wildCardWeek(): Promise<number> {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, own.seasonId));
  return season!.currentWeek!;
}

async function setTeamStats(teamId: string, values: Partial<typeof teamStats.$inferInsert>) {
  await db
    .update(teamStats)
    .set(values)
    .where(and(eq(teamStats.seasonId, own.seasonId), eq(teamStats.teamId, teamId)));
}

async function seasonFootprint() {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, own.seasonId));
  const statuses = await db
    .select({ id: games.id, status: games.status })
    .from(games)
    .where(eq(games.seasonId, own.seasonId))
    .orderBy(asc(games.id));
  return { week: season!.currentWeek, status: season!.status, statuses };
}

type RefusalCase = [string, () => Promise<{ scenario: FastForwardScenario; message: string }>];

const REFUSALS: RefusalCase[] = [
  [
    'an open dismissal',
    async () => {
      await dismissCareerForTest(db, { teamId: 'team-kc', career: own } as TeamPlayer);
      return {
        scenario: { kind: 'champion' },
        message:
          'Este cenário não é possível: o técnico está demitido e ainda não aceitou uma oferta. A carreira está em 2026 · semana 1.',
      };
    },
  ],
  [
    'a completed season',
    async () => {
      await setTeamStats('team-kc', { playoffSeed: 2, playoffFinish: 'champion' });
      await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, own.seasonId));
      return {
        scenario: { kind: 'champion' },
        message:
          'Este cenário não é possível: a temporada 2026 terminou; avance antes até o início da próxima temporada. A carreira está em 2026 · temporada encerrada.',
      };
    },
  ],
  [
    '"fired" past the regular season',
    async () => {
      await atWildCard(3);
      const week = await wildCardWeek();
      return {
        scenario: { kind: 'fired' },
        message: `Este cenário não é possível: a temporada regular de 2026 já terminou. A carreira está em 2026 · playoffs, semana ${week}.`,
      };
    },
  ],
  [
    'a team already eliminated',
    async () => {
      await setTeamStats(await atWildCard(3), { playoffFinish: 'wild_card' });
      const week = await wildCardWeek();
      return {
        scenario: { kind: 'champion' },
        message: `Este cenário não é possível: o time foi eliminado nos playoffs de 2026 (Wild Card, semana ${week}). A carreira está em 2026 · playoffs, semana ${week}.`,
      };
    },
  ],
  [
    'a team out of the playoffs',
    async () => {
      await atWildCard(null);
      const week = await wildCardWeek();
      return {
        scenario: { kind: 'champion' },
        message: `Este cenário não é possível: o time ficou fora dos playoffs de 2026. A carreira está em 2026 · playoffs, semana ${week}.`,
      };
    },
  ],
  [
    'a round already played',
    async () => {
      await atWildCard(3);
      const week = (await wildCardWeek()) + 1;
      await db.update(seasons).set({ currentWeek: week }).where(eq(seasons.id, own.seasonId));
      return {
        scenario: ELIMINATED_WILD_CARD,
        message: `Este cenário não é possível: a rodada Wild Card já foi jogada. A carreira está em 2026 · playoffs, semana ${week}.`,
      };
    },
  ],
  [
    'the 1 seed in a Wild Card scenario',
    async () => {
      await atWildCard(1);
      const week = await wildCardWeek();
      return {
        scenario: { kind: 'alive', round: 'wild_card' },
        message: `Este cenário não é possível: o time é o 1º colocado e folga no Wild Card. A carreira está em 2026 · playoffs, semana ${week}.`,
      };
    },
  ],
  [
    '"alive in R" already reached',
    async () => {
      await atWildCard(3);
      return {
        scenario: { kind: 'alive', round: 'wild_card' },
        message:
          'Cenário já alcançado: o time está vivo na rodada Wild Card, com o jogo por jogar.',
      };
    },
  ],
];

describe('a scenario out of reach', () => {
  it.each(REFUSALS)(
    'is refused before any week is played: %s',
    async (_name, setUp) => {
      const { scenario, message } = await setUp();
      const before = await seasonFootprint();

      const refused = await startFastForward({
        careerId: own.id,
        target: scenarioTarget(scenario),
      });

      expect(refused).toEqual({ ok: false, error: 'invalid_input', message });
      expect(await readMark(db, own.id)).toBeNull();
      expect(await seasonFootprint()).toEqual(before);
    },
    LONG
  );

  it(
    'stops the run when the team game never ends as needed, playing it out and freeing the career',
    async () => {
      steering.perGame = 2;
      steering.never = true;
      await startFastForward({ careerId: own.id, target: scenarioTarget(ELIMINATED_WILD_CARD) });

      const failed = await fastForwardStep({ careerId: own.id });

      expect(failed).toEqual({
        ok: false,
        error: 'not_allowed',
        message:
          'O avanço parou na semana 1: o jogo do time não terminou como o cenário pedia depois de 2 tentativas. A carreira continua na semana 1 e ninguém a segura mais.',
      });
      expect((await teamGameOf(1)).status).toBe('completed');
      expect(await readMark(db, own.id)).toBeNull();
      expect((await seasonFootprint()).week).toBe(1);
      expect(runEvents()).toEqual([
        expect.objectContaining({
          outcome: 'failed',
          scenario: 'eliminated_wild_card',
          attempts: 2,
          steered_games: 0,
        }),
      ]);
    },
    LONG
  );

  it('names the reason a run could not reach its scenario', async () => {
    await startFastForward({ careerId: own.id, target: scenarioTarget({ kind: 'champion' }) });
    nextStep.step = scenarioStepFor({
      kind: 'failed',
      reason: 'o time não se classificou para os playoffs',
    });

    expect(await fastForwardStep({ careerId: own.id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message:
        'O avanço parou na semana 1: o time não se classificou para os playoffs. A carreira continua na semana 1 e ninguém a segura mais.',
    });
    expect(runEvents()).toEqual([
      expect.objectContaining({ outcome: 'failed', scenario: 'champion' }),
    ]);
  });
});
