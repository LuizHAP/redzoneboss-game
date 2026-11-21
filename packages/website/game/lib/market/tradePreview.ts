import { payrollOf } from '@endzone/league/domains/trade/capHit/capHit';
import { rosterAfterTrade } from '@endzone/league/domains/trade/rosterAfterTrade/rosterAfterTrade';
import type { TradeRosterPlayer, TradeSide } from '@endzone/league/domains/trade/types';
import { validateTrade } from '@endzone/league/domains/trade/validateTrade/validateTrade';
import type { TradeInvalid, TradesPage, TradeTeamSide } from '@endzone/shared/types/trade';

export interface SideAfter {
  teamId: string;
  shortName: string;
  payroll: number;
  space: number;
  active: number;
}

export interface TradePreview {
  coach: SideAfter;
  partner: SideAfter;
  /** Why the server would refuse it before the other team answers; null when it may be sent */
  invalid: TradeInvalid | null;
  empty: boolean;
}

function toSide(side: TradeTeamSide): TradeSide {
  return {
    teamId: side.teamId,
    payrollMode: side.payrollMode,
    players: side.players.map((p): TradeRosterPlayer => ({ ...p, isStarter: false })),
  };
}

function after(
  side: TradeSide,
  team: TradeTeamSide,
  cap: number,
  given: string[],
  received: TradeRosterPlayer[]
): SideAfter {
  const players = rosterAfterTrade(side.players, given, received).players;
  const payroll = payrollOf(players, side.payrollMode);
  return {
    teamId: team.teamId,
    shortName: team.shortName,
    payroll,
    space: cap - payroll,
    active: players.filter((p) => p.status === 'active').length,
  };
}

// The same rules the server runs, so the screen blocks a trade before it is sent.
export function tradePreview(page: TradesPage, give: string[], receive: string[]): TradePreview {
  const coach = toSide(page.coach);
  const partner = toSide(page.partner);
  const given = coach.players.filter((p) => give.includes(p.playerId));
  const received = partner.players.filter((p) => receive.includes(p.playerId));
  const empty = give.length === 0 || receive.length === 0;
  return {
    coach: after(coach, page.coach, page.cap, give, received),
    partner: after(partner, page.partner, page.cap, receive, given),
    invalid: empty
      ? null
      : validateTrade({
          coach,
          otherTeamId: partner.teamId,
          other: partner,
          give,
          receive,
          cap: page.cap,
        }),
    empty,
  };
}
