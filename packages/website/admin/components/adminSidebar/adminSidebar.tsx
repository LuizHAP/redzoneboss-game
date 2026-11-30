'use client';

import { ExternalLink, FastForward, Flag, Handshake, Lightbulb, LogOut, Mail } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { SidebarLink } from './components/sidebarLink/sidebarLink';
import type { AdminSidebarProps } from './types';

import { ADMIN_PATHS } from '@admin/lib/adminPaths';

import { SignOutButton } from '@/components/signOutButton/signOutButton';

export function AdminSidebar({ inviteCount, ideaCount, admin }: AdminSidebarProps) {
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
              href={ADMIN_PATHS.invites}
              label="Convites"
              icon={Mail}
              current={pathname.startsWith(ADMIN_PATHS.invites)}
              count={inviteCount}
            />
          </li>
          <li>
            <SidebarLink
              href={ADMIN_PATHS.ideas}
              label="Ideias"
              icon={Lightbulb}
              current={pathname.startsWith(ADMIN_PATHS.ideas)}
              count={ideaCount}
            />
          </li>
          <li>
            <SidebarLink
              href={ADMIN_PATHS.partners}
              label="Parceiros"
              icon={Handshake}
              current={pathname.startsWith(ADMIN_PATHS.partners)}
            />
          </li>
          <li>
            <SidebarLink
              href={ADMIN_PATHS.flags}
              label="Feature flags"
              icon={Flag}
              current={pathname.startsWith(ADMIN_PATHS.flags)}
            />
          </li>
          <li>
            <SidebarLink
              href={ADMIN_PATHS.careers}
              label="Carreiras"
              icon={FastForward}
              current={pathname.startsWith(ADMIN_PATHS.careers)}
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
