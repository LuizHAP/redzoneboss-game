import type { TradeResult, TradesPage } from '@endzone/shared/types/trade';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { OfferBanner } from '@game/lib/market/offerOutcome';
import { tradeBanner, invalidBanner, type TradeNames } from '@game/lib/market/tradeOutcome';
import { tradePreview } from '@game/lib/market/tradePreview';
import { proposeTrade } from '@game/server/actions/trades/proposeTrade';

const toggled = (list: string[], id: string) =>
  list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

export function useTradeBuilder(page: TradesPage) {
  const router = useRouter();
  const [give, setGive] = useState<string[]>([]);
  const [receive, setReceive] = useState<string[]>([]);
  const [answer, setAnswer] = useState<OfferBanner | null>(null);
  const [sending, setSending] = useState(false);

  const preview = tradePreview(page, give, receive);
  const nameOf = (side: TradesPage['coach'], ids: string[]) =>
    side.players.filter((p) => ids.includes(p.playerId)).map((p) => p.name);
  const names: TradeNames = {
    coach: page.coach.shortName,
    partner: page.partner.shortName,
    teams: {
      [page.coach.teamId]: page.coach.shortName,
      [page.partner.teamId]: page.partner.shortName,
    },
    given: nameOf(page.coach, give),
    received: nameOf(page.partner, receive),
    cap: page.cap,
  };
  const closed = page.window.state === 'closed';
  const banner =
    answer ??
    (closed
      ? invalidBanner({ reason: 'window_closed' }, names)
      : preview.invalid !== null
        ? invalidBanner(preview.invalid, names)
        : null);

  const send = async () => {
    setSending(true);
    const result = await proposeTrade({ teamId: page.partner.teamId, give, receive });
    setSending(false);
    if (!result.ok) {
      setAnswer({
        tone: 'bad',
        title: 'Trade not sent',
        text: result.message ?? 'Something went wrong. Try again.',
      });
      return;
    }
    const outcome: TradeResult = result.data;
    setAnswer(tradeBanner(outcome, names));
    if (outcome.accepted) {
      setGive([]);
      setReceive([]);
      router.refresh();
    }
  };

  const change = (update: () => void) => {
    setAnswer(null);
    update();
  };

  return {
    give,
    receive,
    preview,
    banner,
    sending,
    canSend: !closed && !preview.empty && preview.invalid === null && !sending,
    toggleGive: (id: string) => change(() => setGive((list) => toggled(list, id))),
    toggleReceive: (id: string) => change(() => setReceive((list) => toggled(list, id))),
    clear: () =>
      change(() => {
        setGive([]);
        setReceive([]);
      }),
    send,
  };
}
