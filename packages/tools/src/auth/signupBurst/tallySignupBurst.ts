import type { SignupAnswer, SignupBurstTally } from './types';

export function tallySignupBurst(
  answers: SignupAnswer[],
  accountsCreated: number
): SignupBurstTally {
  const refusedByCode: Record<string, number> = {};
  let firstRefusalAt: number | null = null;
  answers.forEach((answer, index) => {
    if (answer.ok) return;
    refusedByCode[answer.code] = (refusedByCode[answer.code] ?? 0) + 1;
    firstRefusalAt ??= index + 1;
  });
  return {
    attempted: answers.length,
    accepted: answers.filter((answer) => answer.ok).length,
    refusedByCode,
    firstRefusalAt,
    accountsCreated,
  };
}

// Every attempt before the first refusal was accepted, so any acceptance or account beyond that
// number came after the limit started refusing.
export function expectedRefusalHeld(tally: SignupBurstTally): boolean {
  if (tally.firstRefusalAt === null) return false;
  const acceptedBefore = tally.firstRefusalAt - 1;
  return tally.accepted === acceptedBefore && tally.accountsCreated <= acceptedBefore;
}
