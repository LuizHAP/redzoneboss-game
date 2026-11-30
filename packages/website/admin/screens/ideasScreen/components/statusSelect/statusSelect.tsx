'use client';

import { IDEA_STATUSES } from '@endzone/shared/constants/ideas';
import { useState, useTransition } from 'react';

import type { StatusSelectProps } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { setIdeaStatus } from '@admin/server/actions/setIdeaStatus';

import { ideaStatusLabels } from '@/lib/ideas/ideaMessages';

export function StatusSelect({ id, status }: StatusSelectProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`status-${id}`} className="text-[13px] font-semibold">
        {adminIdeaMessages.statusLabel}
      </label>
      <select
        id={`status-${id}`}
        value={status}
        disabled={pending}
        onChange={(event) => {
          setMessage(null);
          const next = event.target.value as (typeof IDEA_STATUSES)[number];
          startTransition(async () => {
            const result = await setIdeaStatus({ id, status: next });
            if (!result.ok) setMessage(result.message ?? adminIdeaMessages.actionFailed);
          });
        }}
        className="min-h-11 w-full max-w-xs rounded-lg border border-admin-field bg-admin-well px-3 text-sm md:min-h-10"
      >
        {IDEA_STATUSES.map((option) => (
          <option key={option} value={option}>
            {ideaStatusLabels[option]}
          </option>
        ))}
      </select>
      {message !== null && (
        <p role="alert" className="text-xs text-red-400">
          {message}
        </p>
      )}
    </div>
  );
}
