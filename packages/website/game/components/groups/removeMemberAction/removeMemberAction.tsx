'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { RemoveMemberActionProps } from './types';
import { ConfirmPanel } from '../confirmPanel/confirmPanel';

import { removeGroupMember } from '@game/server/actions/groups/removeGroupMember';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';

export function RemoveMemberAction({ groupId, member, onDone }: RemoveMemberActionProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    if (member.memberId === null) return;
    setError(null);
    setPending(true);
    const result = await removeGroupMember({ groupId, memberId: member.memberId });
    setPending(false);
    if (!result.ok) {
      setError(result.message ?? GROUP_TEXTS.failed);
      return;
    }
    router.refresh();
    onDone();
  };

  return (
    <div className="flex flex-col gap-2">
      <ConfirmPanel
        title={`Remover ${member.username} do grupo?`}
        body="Ele sai das três abas do ranking agora e perde o acesso ao código. Pode entrar de novo com o código, se houver vaga."
        confirmLabel="Remover"
        tone="danger"
        pending={pending}
        onConfirm={() => {
          void remove();
        }}
        onCancel={onDone}
      />
      {error !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
