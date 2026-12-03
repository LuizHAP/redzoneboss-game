import { describe, expect, it } from 'vitest';

import { capOverages, minimumSigningsAfterDraft, type Holding } from './capOveragesForTest';

const CAP = 100;
const MINIMUM = 1;
const COACH = 'team-coach';

function team(teamId: string, base: number, extra: Holding[] = []): Holding[] {
  return [{ playerId: `${teamId}-base`, teamId, salary: base }, ...extra];
}

function snapshot(players: Holding[]): Map<string, Holding> {
  return new Map(players.map((player) => [player.playerId, player]));
}

describe('the AI cap rule across drafts', () => {
  it('accepts a team still over the cap only by a veteran-minimum signing from an earlier draft', () => {
    const draftOneBefore = team('team-a', 100);
    const draftOneAfter = team('team-a', 100, [{ playerId: 'x', teamId: 'team-a', salary: 1 }]);
    const afterOne = minimumSigningsAfterDraft(
      new Set(),
      snapshot([...draftOneBefore, { playerId: 'x', teamId: null, salary: 1 }]),
      draftOneAfter,
      MINIMUM
    );

    const afterTwo = minimumSigningsAfterDraft(
      afterOne,
      snapshot(draftOneAfter),
      draftOneAfter,
      MINIMUM
    );

    expect(capOverages(draftOneAfter, afterTwo, CAP, COACH)).toEqual(new Map());
  });

  it('flags a team over the cap by a player who did not sign at the veteran minimum', () => {
    const before = team('team-a', 90, [{ playerId: 'y', teamId: null, salary: 15 }]);
    const after = team('team-a', 90, [{ playerId: 'y', teamId: 'team-a', salary: 15 }]);
    const signings = minimumSigningsAfterDraft(new Set(), snapshot(before), after, MINIMUM);

    expect(capOverages(after, signings, CAP, COACH)).toEqual(new Map([['team-a', 5]]));
  });

  it("accepts a team's own player re-signed at the veteran minimum", () => {
    const before = team('team-a', 100, [{ playerId: 'z', teamId: 'team-a', salary: 4 }]);
    const after = team('team-a', 100, [{ playerId: 'z', teamId: 'team-a', salary: 1 }]);
    const signings = minimumSigningsAfterDraft(new Set(), snapshot(before), after, MINIMUM);

    expect(capOverages(after, signings, CAP, COACH)).toEqual(new Map());
  });

  it('drops the exception when the signing gets a raise', () => {
    const held = team('team-a', 100, [{ playerId: 'x', teamId: 'team-a', salary: 1 }]);
    const raised = team('team-a', 100, [{ playerId: 'x', teamId: 'team-a', salary: 3 }]);
    const signings = minimumSigningsAfterDraft(new Set(['x']), snapshot(held), raised, MINIMUM);

    expect(capOverages(raised, signings, CAP, COACH)).toEqual(new Map([['team-a', 3]]));
  });

  it('counts a player who joins another team at the veteran minimum as its signing', () => {
    const held = [
      ...team('team-a', 99, [{ playerId: 'x', teamId: 'team-a', salary: 1 }]),
      ...team('team-b', 100),
    ];
    const moved = [
      ...team('team-a', 99),
      ...team('team-b', 100, [{ playerId: 'x', teamId: 'team-b', salary: 1 }]),
    ];
    const signings = minimumSigningsAfterDraft(new Set(), snapshot(held), moved, MINIMUM);

    expect(capOverages(moved, signings, CAP, COACH)).toEqual(new Map());
  });

  it('drops the exception when the signing joins another team above the minimum', () => {
    const held = [
      ...team('team-a', 100, [{ playerId: 'x', teamId: 'team-a', salary: 1 }]),
      ...team('team-b', 100),
    ];
    const moved = [
      ...team('team-a', 100),
      ...team('team-b', 100, [{ playerId: 'x', teamId: 'team-b', salary: 2 }]),
    ];
    const signings = minimumSigningsAfterDraft(new Set(['x']), snapshot(held), moved, MINIMUM);

    expect(capOverages(moved, signings, CAP, COACH)).toEqual(new Map([['team-b', 2]]));
  });

  it("never reports the coach's team", () => {
    const after = team(COACH, 150);

    expect(capOverages(after, new Set(), CAP, COACH)).toEqual(new Map());
  });
});
