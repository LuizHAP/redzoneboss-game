'use client';

import Link from 'next/link';
import { useState } from 'react';

import type { CreateGroupScreenProps } from './types';

import { CreatedGroupCard } from '@game/components/groups/createdGroupCard/createdGroupCard';
import { CreateGroupForm } from '@game/components/groups/createGroupForm/createGroupForm';
import { gamePaths } from '@game/navigation/gamePaths';
import type { CreatedGroup } from '@game/server/actions/groups/types';

export function CreateGroupScreen({ username }: CreateGroupScreenProps) {
  const [created, setCreated] = useState<CreatedGroup | null>(null);

  return (
    <div className="page" data-testid="create-group-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.groups}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            ← Grupos
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            Criar grupo
          </h1>
        </div>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <CreateGroupForm username={username} onCreated={setCreated} done={created !== null} />
          {created !== null && (
            <CreatedGroupCard name={created.name} code={created.code} groupId={created.id} />
          )}
        </div>
      </main>
    </div>
  );
}
