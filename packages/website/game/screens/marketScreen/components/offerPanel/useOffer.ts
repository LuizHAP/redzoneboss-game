import { useState } from 'react';

import type { OfferTarget } from './types';

import {
  bannerOf,
  noCapSpaceBanner,
  outcomeOf,
  type OfferOutcome,
} from '@game/lib/market/offerOutcome';
import { makeOffer } from '@game/server/actions/makeOffer';

const DOLLARS_PER_MILLION = 1_000_000;

export function parseSalary(text: string): number | null {
  const millions = Number(text.replace(',', '.'));
  return Number.isFinite(millions) && millions > 0
    ? Math.round(millions * DOLLARS_PER_MILLION)
    : null;
}

export function useOffer(target: OfferTarget) {
  const { agent } = target;
  const [salaryText, setSalaryText] = useState((agent.askSalary / DOLLARS_PER_MILLION).toFixed(2));
  const [years, setYears] = useState(agent.askYears);
  const [outcome, setOutcome] = useState<OfferOutcome | null>(null);
  const [sending, setSending] = useState(false);

  const salary = parseSalary(salaryText);
  const missing = salary !== null && salary > target.space ? salary - target.space : 0;
  const context = { name: agent.name, cap: target.cap };
  const banner =
    outcome !== null
      ? bannerOf(outcome, context)
      : target.window === 'closed'
        ? bannerOf({ kind: 'refused', reason: 'window_closed' }, context)
        : missing > 0
          ? noCapSpaceBanner(missing, target.cap)
          : null;

  const send = async () => {
    if (salary === null) return;
    setSending(true);
    const result = await makeOffer({ playerId: agent.playerId, salary, years });
    setOutcome(
      result.ok
        ? outcomeOf(result.data)
        : { kind: 'failed', message: result.message ?? 'Something went wrong. Try again.' }
    );
    setSending(false);
  };

  return {
    salaryText,
    setSalaryText,
    years,
    setYears,
    salary,
    outcome,
    banner,
    sending,
    send,
    blocked: salary === null || banner !== null,
    reopen: () => setOutcome(null),
  };
}
