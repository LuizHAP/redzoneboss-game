'use client';

import { IDEA_TITLE_MAX, IDEA_TITLE_MIN } from '@endzone/shared/constants/ideas';
import { cleanIdeaText, ideaTextLength } from '@endzone/shared/utils/ideaText';
import { useState, useTransition } from 'react';

import type { EditTitleFormProps } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { editIdeaTitle } from '@admin/server/actions/editIdeaTitle';

import { counterText } from '@/lib/ideas/ideaMessages';

export function EditTitleForm({ id, title, onDone }: EditTitleFormProps) {
  const [draft, setDraft] = useState(title);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const length = ideaTextLength(cleanIdeaText(draft));

  const save = () => {
    if (length < IDEA_TITLE_MIN || length > IDEA_TITLE_MAX) {
      setError(adminIdeaMessages.titleInvalid);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await editIdeaTitle({ id, title: draft });
      if (result.ok) onDone();
      else setError(result.message ?? adminIdeaMessages.actionFailed);
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`title-${id}`} className="text-[13px] font-semibold">
        {adminIdeaMessages.titleLabel}
      </label>
      <input
        id={`title-${id}`}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        aria-invalid={error !== null}
        className="min-h-11 w-full rounded-lg border border-admin-field bg-admin-well px-3 text-sm md:min-h-10"
      />
      <p className="flex justify-between gap-3 text-xs text-admin-muted">
        <span role={error === null ? undefined : 'alert'} className="text-red-400">
          {error}
        </span>
        <span>{counterText(length, IDEA_TITLE_MAX)}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={save}
          className="inline-flex min-h-11 items-center rounded-lg border border-primary bg-primary px-3.5 text-[13px] font-bold text-white md:min-h-9"
        >
          {adminIdeaMessages.saveTitle}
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
