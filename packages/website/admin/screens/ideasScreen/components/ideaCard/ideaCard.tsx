'use client';

import { useState, useTransition } from 'react';

import type { IdeaCardProps } from './types';
import { DeclineForm } from '../declineForm/declineForm';
import { EditTitleForm } from '../editTitleForm/editTitleForm';
import { StatusSelect } from '../statusSelect/statusSelect';

import { StateChip } from '@admin/components/stateChip/stateChip';
import { adminIdeaMeta, adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { approveIdea } from '@admin/server/actions/approveIdea';

import { formatIdeaDate } from '@/lib/ideas/formatIdeaDate';
import { ideaStatusLabels, votesLabel } from '@/lib/ideas/ideaMessages';

const BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-admin-field px-3.5 text-[13px] font-bold text-admin-ink md:min-h-9';
const TONES = { pending: 'pending', approved: 'good', declined: 'bad' } as const;

export function IdeaCard({ idea }: IdeaCardProps) {
  const [mode, setMode] = useState<'idle' | 'declining' | 'editing'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const close = () => setMode('idle');
  const approvable = idea.moderation !== 'approved';
  const declinable = idea.moderation !== 'declined';

  const approve = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await approveIdea({ id: idea.id });
      if (!result.ok) setMessage(result.message ?? adminIdeaMessages.actionFailed);
    });
  };

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-admin-line bg-admin-surface p-4 md:p-[22px]">
      <article className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-base font-bold leading-snug">{idea.title}</h3>
          <StateChip tone={TONES[idea.moderation]}>
            {adminIdeaMessages.states[idea.moderation]}
          </StateChip>
          {idea.moderation === 'approved' && (
            <>
              <StateChip tone="neutral">{ideaStatusLabels[idea.status]}</StateChip>
              {idea.votes !== null && (
                <span className="text-[13px] font-bold">{votesLabel(idea.votes)}</span>
              )}
            </>
          )}
        </div>
        <p className="text-xs text-admin-muted">
          {adminIdeaMeta(idea.authorUsername, idea.showUsername, formatIdeaDate(idea.createdAt))}
        </p>
        <p className="whitespace-pre-line break-words text-sm leading-[1.45]">{idea.description}</p>
        {idea.declineReason !== null && (
          <p className="rounded-lg border border-red-500/60 bg-red-500/10 px-3 py-2.5 text-sm break-words">
            Recusada: {idea.declineReason}
          </p>
        )}
        {idea.moderation === 'approved' && <StatusSelect id={idea.id} status={idea.status} />}
        {mode === 'declining' && <DeclineForm id={idea.id} onDone={close} />}
        {mode === 'editing' && <EditTitleForm id={idea.id} title={idea.title} onDone={close} />}
        {mode === 'idle' && (
          <div className="flex flex-wrap gap-2">
            {approvable && (
              <button
                type="button"
                className={`${BUTTON} border-primary bg-primary text-white`}
                disabled={pending}
                onClick={approve}
              >
                {adminIdeaMessages.approve}
              </button>
            )}
            {declinable && (
              <button type="button" className={BUTTON} onClick={() => setMode('declining')}>
                {adminIdeaMessages.decline}
              </button>
            )}
            <button type="button" className={BUTTON} onClick={() => setMode('editing')}>
              {adminIdeaMessages.editTitle}
            </button>
          </div>
        )}
        {message !== null && (
          <p role="alert" className="text-xs text-red-400">
            {message}
          </p>
        )}
      </article>
    </li>
  );
}
