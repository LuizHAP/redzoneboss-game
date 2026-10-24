'use client';

import { ExternalLink, Flag, LogOut, Mail } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { SidebarLink } from './components/sidebarLink/sidebarLink';
import type { AdminSidebarProps } from './types';

import { SignOutButton } from '@/components/signOutButton/signOutButton';

const INVITES_PATH = '/admin/invites';
const FLAGS_PATH = '/admin/flags';

export function AdminSidebar({ inviteCount, admin }: AdminSidebarProps) {
  const pathname = usePathname();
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
        <ul className="flex flex-col gap-0.5">
          <li>
            <SidebarLink
              href={INVITES_PATH}
              label="Convites"
              icon={Mail}
              current={pathname.startsWith(INVITES_PATH)}
              count={inviteCount}
            />
          </li>
          <li>
            <SidebarLink
              href={FLAGS_PATH}
              label="Feature flags"
              icon={Flag}
              current={pathname.startsWith(FLAGS_PATH)}
            />
          </li>
        </ul>
      </nav>

      <div className="flex flex-col gap-0.5 p-3">
        <a
          href="/play"
          className="flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-sm text-admin-soft hover:bg-admin-active hover:text-white"
        >
          <ExternalLink aria-hidden className="size-4" />
          Abrir o jogo
        </a>
        <SignOutButton className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm text-admin-soft hover:bg-admin-active hover:text-white disabled:opacity-60">
          <LogOut aria-hidden className="size-4" />
          Sair
        </SignOutButton>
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
