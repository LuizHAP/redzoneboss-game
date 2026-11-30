'use client';

import type { GroupRankingRow } from '@endzone/shared/types/groups';
import { useState } from 'react';

import type { GroupBoardTableProps } from './types';
import { GroupMemberCell } from '../groupMemberCell/groupMemberCell';
import { RemoveMemberAction } from '../removeMemberAction/removeMemberAction';

import { cn } from '@game/lib/utils';
import { RankingChange } from '@game/screens/rankingScreen/components/rankingChange/rankingChange';

const HEAD = 'px-2 py-2.5 font-bold sm:px-3';

export function GroupBoardTable({ rows, groupId, owner }: GroupBoardTableProps) {
  const [removing, setRemoving] = useState<GroupRankingRow | null>(null);

  return (
    <>
      <section className="overflow-hidden rounded-lg border bg-card text-card-foreground">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] border-collapse text-sm">
            <caption className="sr-only">Membros do grupo</caption>
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className={cn(HEAD, 'w-9')}>
                  Pos
                </th>
                <th scope="col" className={cn(HEAD, 'w-11 sm:w-16')}>
                  Var.
                </th>
                <th scope="col" className={HEAD}>
                  Técnico
                </th>
                <th scope="col" className={cn(HEAD, 'text-right')}>
                  Pontos
                </th>
                {owner && (
                  <th scope="col" className={cn(HEAD, 'text-right')}>
                    <span className="sr-only sm:not-sr-only">Ações</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.username}
                  data-testid="group-row"
                  aria-current={row.isMe ? 'true' : undefined}
                  className={cn('border-t', row.isMe && 'bg-primary/10')}
                >
                  <td className="px-2 py-2.5 font-display text-[17px] font-bold sm:px-3">
                    {row.position}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-[13px]">
                    <RankingChange change={row.change} />
                  </td>
                  <td className={cn('px-2 py-2.5 sm:px-3', owner ? 'min-w-28' : 'max-w-0')}>
                    <GroupMemberCell row={row} wrap={owner} />
                  </td>
                  <td className="px-2 py-2.5 text-right font-display text-[17px] font-bold sm:px-3">
                    {row.points}
                  </td>
                  {owner && (
                    <td className="px-2 py-1 text-right sm:px-3">
                      {row.memberId !== null && (
                        <button
                          type="button"
                          aria-label={`Remover ${row.username}`}
                          onClick={() => setRemoving(row)}
                          className="inline-flex min-h-11 items-center px-1 text-[13px] sm:px-2.5 font-bold text-red-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400"
                        >
                          Remover
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {removing !== null && (
        <RemoveMemberAction groupId={groupId} member={removing} onDone={() => setRemoving(null)} />
      )}
    </>
  );
}
