import type { RenewalFactor, RenewalResult, RenewalRow } from '@endzone/shared/types/renewal';

import { formatMoney } from '@game/lib/market/formatMoney';
import type { OfferBanner } from '@game/lib/market/offerOutcome';

export type RenewalOutcome =
  | { kind: 'result'; result: RenewalResult }
  | { kind: 'failed'; message: string };

export function noCapSpaceBanner(missing: number, cap: number): OfferBanner {
  return {
    tone: 'bad',
    title: 'No cap space',
    text: `This renewal puts the 2027 payroll ${formatMoney(missing)} over the ${formatMoney(cap)} cap. Lower the salary, or release a player to free space.`,
  };
}

export function renewalBanner(
  outcome: RenewalOutcome,
  context: { name: string; cap: number }
): OfferBanner {
  if (outcome.kind === 'failed') {
    return { tone: 'bad', title: 'Not sent', text: outcome.message };
  }
  const { result } = outcome;
  if (result.accepted) {
    return {
      tone: 'good',
      title: 'Renewed',
      text: `${context.name} stays on ${formatMoney(result.salary)} a year for ${result.years} ${result.years === 1 ? 'year' : 'years'}. The new contract starts with the next season.`,
    };
  }
  switch (result.reason) {
    case 'interest_low':
      return {
        tone: 'mid',
        title: 'Refused: interest too low',
        text: `${context.name} turned the offer down. Offer closer to his ask, then try again, or he leaves when the next season starts.`,
      };
    case 'no_cap_space':
      return noCapSpaceBanner(result.missing ?? 0, context.cap);
    case 'salary_too_low':
      return {
        tone: 'bad',
        title: 'Salary too low',
        text: 'That salary is under the league minimum. Offer more.',
      };
    case 'years_invalid':
      return { tone: 'bad', title: 'Contract length', text: 'A contract runs from 1 to 5 years.' };
    case 'already_renewed':
      return {
        tone: 'good',
        title: 'Already renewed',
        text: 'He has a new contract for the next season.',
      };
    case 'not_expiring':
      return { tone: 'bad', title: 'Not ending', text: 'His contract does not end this season.' };
    case 'window_closed':
      return {
        tone: 'bad',
        title: 'Renewals are closed',
        text: 'They open when the season is complete and close when you start the next one.',
      };
  }
}

export function factorText(factor: RenewalFactor, row: RenewalRow, salary: number): string {
  if (factor.tag === 'money') {
    if (salary >= row.askSalary) return 'The offer matches what he asks.';
    return `You offered ${formatMoney(row.askSalary - salary)} less than he asks.`;
  }
  if (factor.tag === 'role') {
    return factor.tone === 'good' ? 'He would start for your team.' : 'He would be a backup.';
  }
  return factor.tone === 'good'
    ? 'Your team finished with a good record.'
    : 'Your team did not win enough to attract him.';
}
