import { useState } from 'react';

import type { RenewalOfferPanelProps } from './types';

import {
  noCapSpaceBanner,
  renewalBanner,
  type RenewalOutcome,
} from '@game/lib/renewals/renewalOutcome';
import { offerRenewal } from '@game/server/actions/renewals/offerRenewal';

const DOLLARS_PER_MILLION = 1_000_000;

export function parseSalary(text: string): number | null {
  const millions = Number(text.replace(',', '.'));
  return Number.isFinite(millions) && millions > 0
    ? Math.round(millions * DOLLARS_PER_MILLION)
    : null;
}

export function useRenewalOffer({ page, row, onAnswered }: RenewalOfferPanelProps) {
  const [salaryText, setSalaryText] = useState((row.askSalary / DOLLARS_PER_MILLION).toFixed(2));
  const [years, setYears] = useState(row.askYears);
  const [outcome, setOutcome] = useState<RenewalOutcome | null>(null);
  const [sending, setSending] = useState(false);

  const salary = parseSalary(salaryText);
  const renewed = row.status === 'renewed';
  const missing = salary !== null && salary > page.space ? salary - page.space : 0;
  const context = { name: row.name, cap: page.cap };
  const banner =
    outcome !== null
      ? renewalBanner(outcome, context)
      : page.window === 'closed'
        ? renewalBanner(
            { kind: 'result', result: { accepted: false, reason: 'window_closed' } },
            context
          )
        : missing > 0 && !renewed
          ? noCapSpaceBanner(missing, page.cap)
          : null;

  const send = async () => {
    if (salary === null) return;
    setSending(true);
    const result = await offerRenewal({ playerId: row.playerId, salary, years });
    setOutcome(
      result.ok
        ? { kind: 'result', result: result.data }
        : { kind: 'failed', message: result.message ?? 'Something went wrong. Try again.' }
    );
    setSending(false);
    onAnswered();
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
    renewed,
    blocked: salary === null || renewed || page.window === 'closed' || missing > 0,
  };
}
