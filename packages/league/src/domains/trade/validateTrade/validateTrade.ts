import { ROSTER_LIMITS } from '@endzone/shared/constants/app';
import type { TradeInvalid } from '@endzone/shared/types/trade';

import { MINIMUM_ACTIVE } from '../../market/marketThresholds/marketThresholds';
import { payrollOf } from '../capHit/capHit';
import { rosterAfterTrade } from '../rosterAfterTrade/rosterAfterTrade';
import { MAX_PLAYERS_PER_SIDE } from '../tradeThresholds/tradeThresholds';
import type { TradeRosterPlayer, TradeSide } from '../types';

const REQUIRED_POSITIONS = ['QB', 'K', 'P'];
const TRADABLE = ['active', 'practice_squad'];

export interface TradeCheck {
  coach: TradeSide;
  otherTeamId: string;
  /** Null when the named team is not one of the career's */
  other: TradeSide | null;
  give: string[];
  receive: string[];
  cap: number;
}

function pick(side: TradeSide, ids: string[]): TradeRosterPlayer[] | null {
  const found = ids.map((id) =>
    side.players.find((player) => player.playerId === id && TRADABLE.includes(player.status))
  );
  return found.every((player) => player !== undefined) ? (found as TradeRosterPlayer[]) : null;
}

const activeOf = (players: TradeRosterPlayer[]) => players.filter((p) => p.status === 'active');
const countOf = (players: TradeRosterPlayer[], status: string) =>
  players.filter((p) => p.status === status).length;

// A limit is broken only when the trade makes it worse, so a team already short in the offseason
// can still trade toward a legal roster.
function sideRefusal(
  side: TradeSide,
  given: string[],
  received: TradeRosterPlayer[],
  cap: number
): TradeInvalid[] {
  const before = side.players;
  const after = rosterAfterTrade(before, given, received).players;
  const refusals: TradeInvalid[] = [];
  const payrollBefore = payrollOf(before, side.payrollMode);
  const payrollAfter = payrollOf(after, side.payrollMode);
  if (payrollAfter > cap && payrollAfter > payrollBefore) {
    refusals.push({ reason: 'over_cap', teamId: side.teamId, missing: payrollAfter - cap });
  }
  const activeAfter = countOf(after, 'active');
  const overActive =
    activeAfter > ROSTER_LIMITS.ACTIVE_ROSTER && activeAfter > countOf(before, 'active');
  const squadAfter = countOf(after, 'practice_squad');
  const overSquad =
    squadAfter > ROSTER_LIMITS.PRACTICE_SQUAD && squadAfter > countOf(before, 'practice_squad');
  if (overActive || overSquad) {
    refusals.push({ reason: 'roster_over', teamId: side.teamId, active: activeAfter });
  }
  const had = activeOf(before).map((p) => p.position);
  const has = activeOf(after).map((p) => p.position);
  const lacking = REQUIRED_POSITIONS.filter((p) => had.includes(p) && !has.includes(p));
  const short = activeAfter < MINIMUM_ACTIVE && activeAfter < activeOf(before).length;
  if (lacking.length > 0 || short) {
    refusals.push({ reason: 'roster_short', teamId: side.teamId, lacking, active: activeAfter });
  }
  return refusals;
}

const ORDER = ['over_cap', 'roster_over', 'roster_short'];

export function validateTrade(check: TradeCheck): TradeInvalid | null {
  if (check.otherTeamId === check.coach.teamId) return { reason: 'same_team' };
  const other = check.other;
  if (other === null) return { reason: 'unknown_team' };
  if (check.give.length === 0 || check.receive.length === 0) return { reason: 'empty_side' };
  if (check.give.length > MAX_PLAYERS_PER_SIDE || check.receive.length > MAX_PLAYERS_PER_SIDE) {
    return { reason: 'too_many_players' };
  }
  const all = [...check.give, ...check.receive];
  if (new Set(all).size !== all.length) return { reason: 'duplicate_player' };
  const given = pick(check.coach, check.give);
  if (given === null) return { reason: 'not_on_team', teamId: check.coach.teamId };
  const received = pick(other, check.receive);
  if (received === null) return { reason: 'not_on_team', teamId: other.teamId };
  const refusals = [
    ...sideRefusal(check.coach, check.give, received, check.cap),
    ...sideRefusal(other, check.receive, given, check.cap),
  ];
  refusals.sort((a, b) => ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason));
  return refusals[0] ?? null;
}
