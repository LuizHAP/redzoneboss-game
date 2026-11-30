'use client';

import { cleanGroupName } from '@endzone/shared/utils/groupName';
import { useState, type FormEvent } from 'react';

import type { CreateGroupFormProps } from './types';
import { GroupRefusalNotice } from '../groupRefusalNotice/groupRefusalNotice';

import { Button } from '@game/components/ui/button/button';
import { Input } from '@game/components/ui/input/input';
import { gamePaths } from '@game/navigation/gamePaths';
import { createGroup } from '@game/server/actions/groups/createGroup';

import { GROUP_TEXTS } from '@/lib/groups/groupMessages';
import { readGroupRefusalCode } from '@/lib/groups/groupRefusalCode';

interface Problem {
  message: string;
  code: ReturnType<typeof readGroupRefusalCode>;
}

export function CreateGroupForm({ username, onCreated, done }: CreateGroupFormProps) {
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (cleanGroupName(name) === null) {
      setProblem({ message: GROUP_TEXTS.invalidName, code: null });
      return;
    }
    setProblem(null);
    setPending(true);
    const result = await createGroup({ name });
    setPending(false);
    if (result.ok) {
      onCreated(result.data);
      return;
    }
    setProblem({
      message: result.message ?? GROUP_TEXTS.failed,
      code: readGroupRefusalCode(result.code),
    });
  };

  return (
    <section className="min-w-0 rounded-lg border bg-card p-4 text-card-foreground sm:p-5">
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        1. Nome
      </p>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
      >
        <label htmlFor="group-name" className="mb-1.5 block text-[13px] font-semibold">
          Nome do grupo
        </label>
        <Input
          id="group-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending || done}
          autoComplete="off"
          className="h-11 text-[15px]"
        />
        <p className="mb-3.5 mt-1.5 text-xs text-muted-foreground">
          De 3 a 30 caracteres. Os membros veem o nome do grupo.
        </p>
        <p className="mb-3.5 text-[13px] text-muted-foreground">
          Seu nome de usuário <strong className="text-foreground">{username}</strong> aparece para
          os membros. Seu e-mail nunca aparece.
        </p>
        {problem !== null &&
          (problem.code === null ? (
            <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-400">
              {problem.message}
            </p>
          ) : (
            <div className="mb-3">
              <GroupRefusalNotice
                code={problem.code}
                message={problem.message}
                returnUrl={gamePaths.groupsNew}
              />
            </div>
          ))}
        <Button type="submit" size="lg" className="px-4 font-bold" disabled={pending || done}>
          Criar grupo
        </Button>
      </form>
    </section>
  );
}
