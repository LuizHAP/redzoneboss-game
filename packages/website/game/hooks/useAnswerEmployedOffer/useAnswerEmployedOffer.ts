'use client';

import { useState, useTransition } from 'react';

import { answerEmployedOffer } from '@game/server/actions/employedOffer/answerEmployedOffer';

type Answer = 'accept' | 'decline';

export function useAnswerEmployedOffer(
  offerId: string,
  onAnswered?: (status: 'taken' | 'declined') => void
) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const answer = (choice: Answer) => {
    setError(null);
    startTransition(async () => {
      const result = await answerEmployedOffer({ offerId, answer: choice });
      if (result.ok) {
        onAnswered?.(result.data.status);
        return;
      }
      setError(result.message ?? 'The answer could not be saved. Try again.');
    });
  };

  return { answer, pending, error };
}
