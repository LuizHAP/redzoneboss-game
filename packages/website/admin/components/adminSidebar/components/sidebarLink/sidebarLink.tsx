import Link from 'next/link';

import type { SidebarLinkProps } from './types';

export function SidebarLink({ href, label, icon: Icon, current, count }: SidebarLinkProps) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-sm ${
        current
          ? 'bg-admin-active font-semibold text-white shadow-[inset_2px_0_0_#dc2626]'
          : 'text-[#d9cfcf] hover:bg-admin-active'
      }`}
    >
      <Icon aria-hidden className={`size-4 ${current ? 'text-site-amber' : 'text-admin-faint'}`} />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="min-w-[22px] rounded-full bg-admin-rule px-[7px] py-px text-center text-xs font-semibold text-[#e8dede]">
          {count}
        </span>
      )}
    </Link>
  );
}
