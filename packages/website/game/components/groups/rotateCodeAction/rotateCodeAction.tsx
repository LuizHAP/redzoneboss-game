'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { RotateCodeActionProps } from './types';
import { ConfirmPanel } from '../confirmPanel/confirmPanel';

import { Button } from '@game/components/ui/button/button';
import { rotateGroupCode } from '@game/server/actions/groups/rotateGroupCode';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';

export function RotateCodeAction({ groupId }: RotateCodeActionProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newCode, setNewCode] = useState<string | null>(null);

  const rotate = async () => {
    setError(null);
    setPending(true);
    const result = await rotateGroupCode({ groupId });
    setPending(false);
    if (!result.ok) {
      setError(result.message ?? GROUP_TEXTS.failed);
      return;
    }
    setConfirming(false);
    setNewCode(result.data.code);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="border-t pt-3.5">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="px-4 font-bold"
          onClick={() => {
            setNewCode(null);
            setConfirming(true);
          }}
        >
          Trocar código
        </Button>
      </div>
      {confirming && (
        <ConfirmPanel
          title="Trocar o código do grupo?"
          body="O código e o link atuais param de funcionar na hora. Os membros continuam no grupo."
          confirmLabel="Trocar código"
          tone="primary"
          pending={pending}
          onConfirm={() => {
            void rotate();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
      {error !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {newCode !== null && (
        <div
          role="status"
          className="rounded-lg border border-green-600 bg-green-600/10 px-3 py-2.5 text-sm dark:border-green-400 dark:bg-green-400/10"
        >
          {GROUP_TEXTS.rotated} Novo código:{' '}
          <strong className="font-mono tracking-[2px]">{newCode}</strong>
        </div>
      )}
    </div>
  );
}
