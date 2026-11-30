'use client';

import { IDEA_DESCRIPTION_MAX, IDEA_TITLE_MAX } from '@endzone/shared/constants/ideas';
import { cleanIdeaText, ideaTextLength } from '@endzone/shared/utils/ideaText';
import { useState } from 'react';

import { AuthorChoice } from './components/authorChoice/authorChoice';
import { CharCounter } from './components/charCounter/charCounter';
import { SentNotice } from './components/sentNotice/sentNotice';
import type { IdeaFormErrors, IdeaFormProps } from './types';
import { validateIdeaFields } from './validateIdeaFields';

import { cn } from '@game/lib/utils';
import { submitIdea } from '@game/server/actions/ideas/submitIdea';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

const FIELD =
  'w-full rounded-lg border bg-background px-3 py-2.5 text-[15px] leading-snug [overflow-wrap:anywhere]';
const NO_ERRORS: IdeaFormErrors = { title: null, description: null };

export function IdeaForm({ username, usernameChosen, limitReached }: IdeaFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showUsername, setShowUsername] = useState(false);
  const [errors, setErrors] = useState<IdeaFormErrors>(NO_ERRORS);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) return <SentNotice />;

  const titleLength = ideaTextLength(cleanIdeaText(title));
  const descriptionLength = ideaTextLength(cleanIdeaText(description));

  const submit = async () => {
    if (limitReached || pending) return;
    setRefusal(null);
    const found = validateIdeaFields(title, description);
    setErrors(found);
    if (found.title !== null || found.description !== null) return;
    if (showUsername && !usernameChosen) {
      setRefusal(ideaMessages.usernameNotChosen);
      return;
    }
    setPending(true);
    try {
      const result = await submitIdea({ title, description, showUsername });
      if (result.ok) {
        setSent(true);
      } else {
        setRefusal(result.message ?? ideaMessages.submitFailed);
      }
    } catch {
      setRefusal(ideaMessages.submitFailed);
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div>
        <label htmlFor="idea-title" className="mb-1.5 block text-[13px] font-semibold">
          {ideaMessages.titleLabel}
        </label>
        <input
          id="idea-title"
          className={cn(FIELD, 'min-h-11', errors.title !== null && 'border-2 border-red-600')}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={errors.title !== null}
        />
        <div className="mt-1 flex min-h-4 justify-between gap-3">
          <span className="text-xs text-red-600 dark:text-red-400">{errors.title}</span>
          <CharCounter length={titleLength} max={IDEA_TITLE_MAX} />
        </div>
      </div>
      <div>
        <label htmlFor="idea-description" className="mb-1.5 block text-[13px] font-semibold">
          {ideaMessages.descriptionLabel}
        </label>
        <textarea
          id="idea-description"
          rows={5}
          className={cn(FIELD, errors.description !== null && 'border-2 border-red-600')}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          aria-invalid={errors.description !== null}
        />
        <div className="mt-1 flex min-h-4 justify-between gap-3">
          <span className="text-xs text-red-600 dark:text-red-400">{errors.description}</span>
          <CharCounter length={descriptionLength} max={IDEA_DESCRIPTION_MAX} />
        </div>
      </div>
      <AuthorChoice
        showUsername={showUsername}
        onChange={setShowUsername}
        username={username}
        usernameChosen={usernameChosen}
      />
      {refusal !== null && (
        <p
          role="alert"
          className="rounded-lg border border-red-600 bg-red-600/10 px-3.5 py-3 text-sm leading-snug"
        >
          {refusal}
        </p>
      )}
      <button
        type="submit"
        aria-disabled={limitReached || pending ? true : undefined}
        className={cn(
          'inline-flex min-h-11 w-full items-center justify-center rounded-lg px-4 text-sm font-bold',
          limitReached
            ? 'cursor-not-allowed border bg-muted text-muted-foreground'
            : 'bg-primary text-primary-foreground hover:bg-primary/90'
        )}
      >
        {ideaMessages.send}
      </button>
    </form>
  );
}
