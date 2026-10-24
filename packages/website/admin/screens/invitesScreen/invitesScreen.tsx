'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { InviteTable } from './components/inviteTable/inviteTable';
import { InviteToolbar } from './components/inviteToolbar/inviteToolbar';
import { InviteTotalsRow } from './components/inviteTotalsRow/inviteTotalsRow';
import type { InvitesScreenProps } from './types';

import { filterInvites, type InviteFilter } from '@admin/lib/inviteFilters';

export function InvitesScreen({ rows, totals, gameOpen }: InvitesScreenProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<InviteFilter>('all');
  const shown = filterInvites(rows, search, filter);

  return (
    <main className="mx-auto flex max-w-[1160px] flex-col gap-7 px-4 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
            Convites do jogo
          </h1>
          <p className="text-[15px] text-admin-muted">
            Quem foi convidado, quem já entrou e quem está jogando.
            {gameOpen ? ' O jogo está aberto ao público.' : ' O jogo segue fechado ao público.'}
          </p>
        </div>
        <Link
          href="/admin/invites/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border-b-[3px] border-site-amber bg-site-red px-5 text-sm font-bold uppercase tracking-widest text-white hover:bg-site-red-hover"
        >
          <Plus aria-hidden className="size-[18px]" />
          Convidar
        </Link>
      </div>

      <InviteTotalsRow totals={totals} />

      <section
        aria-labelledby="convidados"
        className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line px-5 py-4">
          <h2
            id="convidados"
            className="font-display text-[22px] font-semibold uppercase tracking-wide"
          >
            Convidados
          </h2>
          <InviteToolbar
            search={search}
            onSearch={setSearch}
            filter={filter}
            onFilter={setFilter}
          />
        </div>
        <InviteTable rows={shown} gameOpen={gameOpen} />
        <p className="border-t border-admin-line px-5 py-3.5 text-[13px] text-admin-muted">
          {shown.length} de {rows.length} convidados
        </p>
      </section>
    </main>
  );
}
