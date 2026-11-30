'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { LeaveGroupActionProps } from './types';
import { ConfirmPanel } from '../confirmPanel/confirmPanel';

import { Button } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';
import { leaveGroup } from '@game/server/actions/groups/leaveGroup';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';

const KEPT = 'Você sai das três abas do ranking agora e mantém seus pontos e sua conta.';

function bodyOf({ owner, lastMember }: Pick<LeaveGroupActionProps, 'owner' | 'lastMember'>) {
  if (lastMember)
    return `${KEPT} Como você é o último membro, o grupo acaba e o código para de funcionar.`;
  const rejoin = `${KEPT} Pode entrar de novo com o código, se houver vaga.`;
  return owner ? `${rejoin} Se o dono sair, quem entrou primeiro vira o dono.` : rejoin;
}

export function LeaveGroupAction({ groupId, owner, lastMember }: LeaveGroupActionProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const leave = async () => {
    setError(null);
    setPending(true);
    const result = await leaveGroup({ groupId });
    if (result.ok) {
      router.push(gamePaths.groups);
      return;
    }
    setPending(false);
    setError(result.message ?? GROUP_TEXTS.failed);
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="px-4 font-bold text-red-700 dark:text-red-400"
        onClick={() => setConfirming(true)}
      >
        Sair do grupo
      </Button>
      {confirming && (
        <ConfirmPanel
          title="Sair do grupo?"
          body={bodyOf({ owner, lastMember })}
          confirmLabel="Sair"
          tone="danger"
          pending={pending}
          onConfirm={() => {
            void leave();
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
      {error !== null && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
