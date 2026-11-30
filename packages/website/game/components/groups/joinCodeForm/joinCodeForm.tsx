'use client';

import { GROUP_CODE_LENGTH } from '@endzone/shared/constants/groups';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import type { JoinCodeFormProps } from './types';
import { GroupRefusalNotice } from '../groupRefusalNotice/groupRefusalNotice';
import type { GroupRefusalNoticeProps } from '../groupRefusalNotice/types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';
import { joinGroup } from '@game/server/actions/groups/joinGroup';

import { GROUP_TEXTS, groupRefusalMessage } from '@/lib/groups/groupMessages';
import { readGroupRefusalCode } from '@/lib/groups/groupRefusalCode';

type Notice = Omit<GroupRefusalNoticeProps, 'code' | 'returnUrl'> & {
  code: GroupRefusalNoticeProps['code'] | null;
};

const FIELD_TONE = {
  idle: 'border-red-600 ring-[3px] ring-red-600/40',
  bad: 'border-red-600 dark:border-red-400',
  locked: 'border-input opacity-55',
} as const;

function toneOf(notice: Notice | null): keyof typeof FIELD_TONE {
  if (notice?.code === 'locked') return 'locked';
  return notice?.code === 'wrong_code' || notice?.code === 'group_full' ? 'bad' : 'idle';
}

export function JoinCodeForm({ initialCode, lockedMinutes, via }: JoinCodeFormProps) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(
    lockedMinutes === null
      ? null
      : { code: 'locked', message: groupRefusalMessage('locked', lockedMinutes) }
  );
  const locked = notice?.code === 'locked';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    setPending(true);
    const result = await joinGroup({ code, via });
    if (result.ok && !result.data.alreadyMember) {
      router.push(gamePaths.group(result.data.groupId));
      return;
    }
    setPending(false);
    if (result.ok) {
      setNotice({
        code: 'already_member',
        message: GROUP_TEXTS.alreadyMember,
        groupId: result.data.groupId,
      });
      return;
    }
    setNotice({
      code: readGroupRefusalCode(result.code),
      message: result.message ?? GROUP_TEXTS.failed,
    });
  };

  return (
    <section className="w-full max-w-[480px] rounded-lg border bg-card p-4 text-card-foreground sm:p-5">
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
      >
        <label htmlFor="group-code" className="mb-1.5 block text-[13px] font-semibold">
          Código do grupo
        </label>
        <input
          id="group-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          maxLength={GROUP_CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          disabled={locked || pending}
          className={cn(
            'h-11 w-full rounded-lg border-2 bg-background px-3 font-mono text-[22px] font-bold uppercase tracking-[6px] focus-visible:outline-none',
            FIELD_TONE[toneOf(notice)]
          )}
        />
        <p className="mb-3.5 mt-1.5 text-xs text-muted-foreground">
          8 caracteres. Maiúsculas e minúsculas valem igual.
        </p>
        <Button type="submit" size="lg" className="px-4 font-bold" disabled={locked || pending}>
          Entrar no grupo
        </Button>
        {notice?.code === null && (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
            {notice.message}
          </p>
        )}
        {notice?.code != null && (
          <GroupRefusalNotice
            {...notice}
            code={notice.code}
            returnUrl={gamePaths.groupsJoin(code === '' ? undefined : code)}
          />
        )}
        <p className="mt-3.5 text-[13px] text-muted-foreground">
          Ao entrar, seu nome de usuário e seus pontos aparecem para os membros do grupo.
        </p>
      </form>
    </section>
  );
}
