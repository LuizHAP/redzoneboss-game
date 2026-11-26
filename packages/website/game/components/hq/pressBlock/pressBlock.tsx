'use client';

import type { PressTone, PressView } from '@endzone/shared/types/press';
import { useState, useTransition } from 'react';

import { PressAnsweredPanel } from './components/pressAnsweredPanel/pressAnsweredPanel';
import { PressAnswerList } from './components/pressAnswerList/pressAnswerList';
import type { PressBlockProps } from './types';

import { KIND_LABELS, weekLabel } from '@game/lib/press/pressLabels';
import { answerPress } from '@game/server/actions/answerPress';

import { trackEvent } from '@/lib/analytics/trackEvent';

const FAILED = 'The answer could not be sent. Try again.';

export function PressBlock({ press, onAnswered }: PressBlockProps) {
  const [pending, startTransition] = useTransition();
  const [answeredView, setAnsweredView] = useState<PressView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const view = answeredView?.id === press.id ? answeredView : press;

  const answer = (tone: PressTone) => {
    setError(null);
    startTransition(async () => {
      const result = await answerPress({ questionId: view.id, tone });
      if (!result.ok) {
        setError(result.message ?? FAILED);
        return;
      }
      setAnsweredView(result.data);
      onAnswered?.(view.id);
      trackEvent('feature_used', { feature: 'press_conference' });
    });
  };

  return (
    <div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {KIND_LABELS[view.kind]}
          </p>
          <span className="text-[13px] text-muted-foreground">{weekLabel(view.week)}</span>
        </div>
        <p className="mt-1.5 text-[17px] font-semibold leading-snug">{view.question}</p>
      </div>
      {view.answered === null ? (
        <>
          <PressAnswerList answers={view.answers} disabled={pending} onAnswer={answer} />
          {error !== null && (
            <p role="alert" className="border-t px-4 py-2.5 text-sm font-semibold text-red-500">
              {error}
            </p>
          )}
          <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
            Unanswered, it expires when your next game is played. The effect shows after you answer.
          </p>
        </>
      ) : (
        <PressAnsweredPanel answered={view.answered} />
      )}
    </div>
  );
}
