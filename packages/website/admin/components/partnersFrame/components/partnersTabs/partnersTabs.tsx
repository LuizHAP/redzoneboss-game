'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { PartnersFrameProps } from '../../types';

import { ADMIN_PATHS } from '@admin/lib/adminPaths';

export function PartnersTabs({ counts }: Pick<PartnersFrameProps, 'counts'>) {
  const pathname = usePathname();
  const tabs = [
    { href: ADMIN_PATHS.partners, label: 'Prospectos', count: counts.prospects },
    { href: ADMIN_PATHS.partnersQueue, label: 'Fila semanal', count: null },
    { href: ADMIN_PATHS.partnerApplications, label: 'Candidaturas', count: counts.applications },
    { href: ADMIN_PATHS.partnerLinks, label: 'Cadastros por link', count: null },
  ];

  return (
    <nav
      aria-label="Seções de parceiros"
      className="flex flex-wrap gap-1 border-b border-admin-line"
    >
      {tabs.map(({ href, label, count }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 px-3.5 text-sm font-semibold ${
              current
                ? 'border-site-red text-white'
                : 'border-transparent text-admin-soft hover:text-white'
            }`}
          >
            {label}
            {count !== null && <span className="font-medium text-admin-muted">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
