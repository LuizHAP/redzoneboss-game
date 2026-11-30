import { GROUP_MEMBER_LIMIT } from '@endzone/shared/constants/groups';
import Link from 'next/link';

import type { GroupScreenProps } from './types';

import { GroupBoardNote } from '@game/components/groups/groupBoardNote/groupBoardNote';
import { GroupBoardTable } from '@game/components/groups/groupBoardTable/groupBoardTable';
import { GroupBoardTabs } from '@game/components/groups/groupBoardTabs/groupBoardTabs';
import { InviteCard } from '@game/components/groups/inviteCard/inviteCard';
import { LeaveGroupAction } from '@game/components/groups/leaveGroupAction/leaveGroupAction';
import { gamePaths } from '@game/navigation/gamePaths';

export function GroupScreen({ page, board, now }: GroupScreenProps) {
  const { group } = page;
  const current = page.boards[board];
  const places = `${group.memberCount} de ${GROUP_MEMBER_LIMIT} membros`;

  return (
    <div className="page" data-testid="group-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.groups}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            ← Grupos
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            {group.name}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {group.isOwner
              ? `${places} · você é o dono`
              : `${places} · dono: ${group.ownerUsername}`}
          </p>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-[1fr_320px]">
          <div className="flex min-w-0 flex-col gap-3">
            <GroupBoardTabs groupId={group.id} current={board} />
            <GroupBoardNote board={current} now={new Date(now)} />
            <GroupBoardTable rows={current.rows} groupId={group.id} owner={group.isOwner} />
          </div>
          <aside className="flex min-w-0 flex-col gap-3">
            <InviteCard groupId={group.id} code={group.code} owner={group.isOwner} />
            <LeaveGroupAction
              groupId={group.id}
              owner={group.isOwner}
              lastMember={group.memberCount === 1}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
