'use client';

import { IDEA_DECLINE_REASON_MAX } from '@endzone/shared/constants/ideas';
import { ideaTextLength } from '@endzone/shared/utils/ideaText';
import { useState, useTransition } from 'react';

import type { DeclineFormProps } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { declineIdea } from '@admin/server/actions/declineIdea';

import { counterText } from '@/lib/ideas/ideaMessages';

export function DeclineForm({ id, onDone }: DeclineFormProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const length = ideaTextLength(reason);

  const confirm = () => {
    setFailure(null);
    if (reason.trim() === '') {
      setError(adminIdeaMessages.declineMissing);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await declineIdea({ id, reason });
      if (result.ok) onDone();
      else if (result.error === 'invalid_input') setError(result.message ?? null);
      else setFailure(result.message ?? adminIdeaMessages.actionFailed);
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`decline-${id}`} className="text-[13px] font-semibold">
        {adminIdeaMessages.declineLabel}
      </label>
      <textarea
        id={`decline-${id}`}
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        aria-invalid={error !== null}
        className={`w-full rounded-lg border bg-admin-well p-3 text-sm ${
          error === null ? 'border-admin-field' : 'border-2 border-red-500'
        }`}
      />
      <p className="flex justify-between gap-3 text-xs text-admin-muted">
        <span className="text-red-400">{error}</span>
        <span className={length > IDEA_DECLINE_REASON_MAX ? 'text-red-400' : undefined}>
          {counterText(length, IDEA_DECLINE_REASON_MAX)}
        </span>
      </p>
      {failure !== null && (
        <p role="alert" className="text-xs text-red-400">
          {failure}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={confirm}
          className="inline-flex min-h-11 items-center rounded-lg border border-red-600 bg-red-600 px-3.5 text-[13px] font-bold text-white md:min-h-9"
        >
          {adminIdeaMessages.confirmDecline}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="inline-flex min-h-11 items-center rounded-lg border border-admin-field px-3.5 text-[13px] font-bold md:min-h-9"
        >
          {adminIdeaMessages.cancel}
        </button>
      </div>
    </div>
  );
}
