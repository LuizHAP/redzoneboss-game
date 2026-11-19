import type { DraftProspect } from '@endzone/database/schema/draftProspects';
import type { Draft } from '@endzone/database/schema/drafts';
import type { Database } from '@endzone/database/types';

import { completeDraft } from './completeDraft';
import { DraftRefusal } from './draftRefusal';
import { loadDraftContext, type DraftContext } from './loadDraftContext';
import { writeDraftPicks, type MadePick } from './writeDraftPicks';
import { chooseProspect } from '../../domains/draft/chooseProspect/chooseProspect';
import { freeNumber } from '../../domains/draft/jerseyNumber/jerseyNumber';
import { slotContract } from '../../domains/draft/slotScale/slotContract';
import { teamNeeds } from '../../domains/draft/teamNeeds/teamNeeds';

export type PickStop = 'one' | 'coach' | 'end';
export type CoachPlan =
  | { kind: 'prospect'; prospectId: string }
  | { kind: 'auto' }
  | { kind: 'pass' };

export interface CoachOutcome {
  outcome: 'drafted' | 'passed';
  by: 'coach' | 'auto' | null;
  round: number;
  position: string | null;
  reason: 'no_cap_space' | 'coach' | null;
}

export interface RunResult {
  picks: number;
  completed: boolean;
  coach: CoachOutcome[];
  coachRookies: number | null;
}

function choose(
  context: DraftContext,
  board: DraftProspect[],
  teamId: string,
  plan: CoachPlan | undefined,
  salary: number
): DraftProspect | null {
  const space = context.space.get(teamId) ?? 0;
  if (plan?.kind === 'prospect') {
    const entry = board.find((candidate) => candidate.id === plan.prospectId);
    if (entry === undefined) {
      throw new DraftRefusal('prospect_unavailable', 'That prospect is no longer available');
    }
    if (salary > space)
      throw new DraftRefusal(
        'no_cap_space',
        `Not enough cap space: you need $${((salary - space) / 1_000_000).toFixed(2)}M more`,
        salary - space
      );
    return entry;
  }
  const entry = chooseProspect(board, teamNeeds(context.players.get(teamId) ?? []));
  return entry !== null && salary <= space ? entry : null;
}

function signRookie(context: DraftContext, teamId: string, entry: DraftProspect, salary: number) {
  const taken = context.numbers.get(teamId) ?? new Set<number>();
  const number = freeNumber(entry.position, taken);
  taken.add(number);
  context.numbers.set(teamId, taken);
  context.space.set(teamId, (context.space.get(teamId) ?? 0) - salary);
  context.players.set(teamId, [
    ...(context.players.get(teamId) ?? []),
    { position: entry.position, overall: entry.overallRating, age: entry.age },
  ]);
  return number;
}

export async function runDraftPicks(
  tx: Database,
  draft: Draft,
  stop: PickStop,
  plan?: CoachPlan
): Promise<RunResult> {
  const context = await loadDraftContext(tx, draft);
  const board = [...context.board];
  const made: MadePick[] = [];
  const coach: CoachOutcome[] = [];
  let explicit = plan;

  for (const slot of context.pending) {
    const isCoach = slot.teamId === context.coachTeamId;
    if (isCoach && explicit === undefined && stop === 'coach') break;
    if (made.length > 0 && stop === 'one') break;

    const { salary, years } = slotContract(slot.overall);
    const base = { overall: slot.overall, teamId: slot.teamId, salary, years, number: 0 };
    const entry =
      explicit?.kind === 'pass' ? null : choose(context, board, slot.teamId, explicit, salary);
    if (entry === null) {
      const byCoach = explicit?.kind === 'pass';
      const reason = byCoach ? 'coach' : 'no_cap_space';
      made.push({ ...base, outcome: 'passed', madeBy: null, passReason: reason, prospect: null });
      if (isCoach)
        coach.push({ outcome: 'passed', by: null, round: slot.round, position: null, reason });
    } else {
      board.splice(board.indexOf(entry), 1);
      let madeBy: MadePick['madeBy'] = 'ai';
      if (isCoach) madeBy = explicit?.kind === 'prospect' ? 'coach' : 'auto';
      made.push({
        ...base,
        number: signRookie(context, slot.teamId, entry, salary),
        outcome: 'drafted',
        madeBy,
        passReason: null,
        prospect: entry,
      });
      if (isCoach) {
        coach.push({
          outcome: 'drafted',
          by: madeBy === 'coach' ? 'coach' : 'auto',
          round: slot.round,
          position: entry.position,
          reason: null,
        });
      }
    }
    explicit = undefined;
  }

  const last = made[made.length - 1];
  const nextPick = last === undefined ? draft.currentPick : last.overall + 1;
  const completed = nextPick > draft.totalPicks;
  await writeDraftPicks(tx, draft.id, draft.careerId, made, nextPick);
  const done = completed
    ? await completeDraft(tx, { ...draft, currentPick: nextPick }, context.coachTeamId)
    : null;
  return { picks: made.length, completed, coach, coachRookies: done?.coachRookies ?? null };
}
