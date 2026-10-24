'use client';

import { ExternalLink, Mail } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { SignOutButton } from './components/signOutButton/signOutButton';
import type { AdminSidebarProps } from './types';

const INVITES_PATH = '/admin/invites';

export function AdminSidebar({ inviteCount, admin }: AdminSidebarProps) {
  const onInvites = usePathname().startsWith(INVITES_PATH);
  const initial = (admin.name ?? admin.email).charAt(0).toUpperCase();

  return (
    <aside
      aria-label="Navegação do admin"
      className="flex w-full flex-col border-admin-line bg-admin-sidebar text-admin-ink md:min-h-screen md:w-[248px] md:shrink-0 md:border-r"
    >
      <div className="flex items-center gap-2.5 border-b border-admin-line bg-admin-band px-3.5 py-4">
        <span
          aria-hidden
          className="flex size-[34px] shrink-0 items-center justify-center rounded-lg border-b-[3px] border-site-amber bg-site-red font-display text-[15px] font-bold text-white"
        >
          RB
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-display text-base font-bold uppercase tracking-wider">
            Redzone Boss
          </span>
          <span className="text-xs text-admin-muted">Admin</span>
        </div>
      </div>

      <nav aria-label="Principal" className="flex-1 border-b border-admin-rule p-3">
        <Link
          href={INVITES_PATH}
          aria-current={onInvites ? 'page' : undefined}
          className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-sm ${
            onInvites
              ? 'bg-admin-active font-semibold text-white shadow-[inset_2px_0_0_#dc2626]'
              : 'text-[#d9cfcf] hover:bg-admin-active'
          }`}
        >
          <Mail
            aria-hidden
            className={`size-4 ${onInvites ? 'text-site-amber' : 'text-admin-faint'}`}
          />
          <span className="flex-1">Convites</span>
          <span className="min-w-[22px] rounded-full bg-admin-rule px-[7px] py-px text-center text-xs font-semibold text-[#e8dede]">
            {inviteCount}
          </span>
        </Link>
      </nav>

      <div className="flex flex-col gap-0.5 p-3">
        <a
          href="/play"
          className="flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-sm text-admin-soft hover:bg-admin-active hover:text-white"
        >
          <ExternalLink aria-hidden className="size-4" />
          Abrir o jogo
        </a>
        <SignOutButton />
      </div>

      <div className="flex items-center gap-2.5 border-t border-admin-line bg-admin-band p-3.5">
        <span
          aria-hidden
          className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-admin-line text-[13px] font-semibold"
        >
          {initial}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[13px] font-semibold">{admin.name ?? admin.email}</span>
          <span className="truncate text-xs text-admin-muted">
            {admin.name === null ? 'Administrador' : admin.email}
          </span>
        </div>
      </div>
    </aside>
  );
}
