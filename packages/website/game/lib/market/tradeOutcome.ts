import type { TradeInvalid, TradeReason, TradeResult } from '@endzone/shared/types/trade';

import { formatMoney } from './formatMoney';
import type { OfferBanner } from './offerOutcome';

export interface TradeNames {
  coach: string;
  partner: string;
  /** Team id to nickname, for the reasons that name a team */
  teams: Record<string, string>;
  given: string[];
  received: string[];
  cap: number;
}

const list = (names: string[]) => names.join(' and ');

const PLAIN: Partial<Record<TradeReason, OfferBanner>> = {
  window_closed: {
    tone: 'bad',
    title: 'Trades are closed',
    text: 'The trade deadline passed after week 9. Trades open again when the season is complete.',
  },
  game_in_progress: {
    tone: 'bad',
    title: 'Game in progress',
    text: 'One of the two teams is playing. Send the trade when the game ends.',
  },
  empty_side: {
    tone: 'bad',
    title: 'Pick both sides',
    text: 'Pick at least one player on each side.',
  },
  too_many_players: {
    tone: 'bad',
    title: 'Too many players',
    text: 'A trade takes up to 10 players on each side.',
  },
  not_pending: {
    tone: 'bad',
    title: 'Offer gone',
    text: 'This offer is no longer waiting: it expired or a player in it moved.',
  },
};

export function invalidBanner(invalid: TradeInvalid, names: TradeNames): OfferBanner {
  const team = (invalid.teamId === undefined ? undefined : names.teams[invalid.teamId]) ?? 'A team';
  switch (invalid.reason) {
    case 'over_cap':
      return {
        tone: 'bad',
        title: 'Over the cap',
        text: `This trade puts the ${team} ${formatMoney(invalid.missing ?? 0)} over the ${formatMoney(names.cap)} cap. Give more salary or ask for less, then send it.`,
      };
    case 'roster_over':
    case 'roster_short': {
      const lacking = invalid.lacking ?? [];
      return {
        tone: 'bad',
        title: 'Roster limits',
        text:
          lacking.length > 0
            ? `The ${team} would be left without a ${lacking.join(', a ')}. Each team must keep a QB, a K and a P.`
            : `The ${team} would have ${invalid.active ?? 0} active players. Each team must keep between 46 and 53 active players, plus up to 16 on the practice squad.`,
      };
    }
    default:
      return (
        PLAIN[invalid.reason] ?? {
          tone: 'bad',
          title: 'Trade not possible',
          text: 'A player in it is no longer on his team. Pick the players again.',
        }
      );
  }
}

export function tradeBanner(result: TradeResult, names: TradeNames): OfferBanner {
  if (result.accepted) {
    return {
      tone: 'good',
      title: 'Trade done',
      text: `${list(names.received)} ${names.received.length === 1 ? 'joins' : 'join'} the ${names.coach}; ${list(names.given)} ${names.given.length === 1 ? 'goes' : 'go'} to the ${names.partner}. Contracts stay as they are, and both depth charts are updated.`,
    };
  }
  if (result.reason === 'refused') {
    return result.gap === 'close'
      ? {
          tone: 'mid',
          title: 'Refused, but close',
          text: `The ${names.partner} want a little more for ${list(names.received)}. Add a player or ask for less, then try again.`,
        }
      : {
          tone: 'bad',
          title: 'Refused, far from it',
          text: `The ${names.partner} value ${list(names.received)} well above what you offer. Offer better or younger players, or ask for less.`,
        };
  }
  return invalidBanner(result, names);
}
