'use client';

import { GROUP_MEMBER_LIMIT } from '@endzone/shared/constants/groups';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { MemberInviteProps } from './types';

import { GroupRefusalNotice } from '@game/components/groups/groupRefusalNotice/groupRefusalNotice';
import { Button, buttonVariants } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';
import { joinGroup } from '@game/server/actions/groups/joinGroup';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';
import { readGroupRefusalCode } from '@/lib/groups/groupRefusalCode';
import { inviteTitle, LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

interface Refusal {
  code: ReturnType<typeof readGroupRefusalCode>;
  message: string;
}

export function MemberInvite({ code, preview, username }: MemberInviteProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const join = async () => {
    setRefusal(null);
    setPending(true);
    const result = await joinGroup({ code, via: 'link' });
    if (result.ok) {
      router.push(gamePaths.group(result.data.groupId));
      return;
    }
    setPending(false);
    setRefusal({
      code: readGroupRefusalCode(result.code),
      message: result.message ?? GROUP_TEXTS.failed,
    });
  };

  return (
    <>
      {preview.league === true ? (
        <p className="mb-1 text-[13px] text-muted-foreground">{inviteTitle(preview.name)}</p>
      ) : (
        <p className="mb-1 text-[13px] text-muted-foreground">Você foi convidado para o grupo</p>
      )}
      <h1 className="font-display text-[22px] font-bold leading-tight sm:text-[26px]">
        {preview.name}
      </h1>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {preview.memberCount} de {GROUP_MEMBER_LIMIT} membros. Ao entrar, seu nome de usuário{' '}
        <strong className="text-foreground">{username}</strong> e seus pontos aparecem para o grupo.
      </p>
      {refusal !== null &&
        (refusal.code === null ? (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
            {refusal.message}
          </p>
        ) : (
          <GroupRefusalNotice
            code={refusal.code}
            message={refusal.message}
            returnUrl={gamePaths.groupsJoin(code)}
          />
        ))}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          size="lg"
          className="px-4 font-bold"
          disabled={pending}
          onClick={() => {
            void join();
          }}
        >
          {preview.league === true ? LEAGUE_TEXTS.joinInvite : 'Entrar no grupo'}
        </Button>
        <Link
          href={gamePaths.groups}
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'px-4 font-bold')}
        >
          Agora não
        </Link>
      </div>
    </>
  );
}
