import { Plus } from 'lucide-react';
import Link from 'next/link';

import { PartnersTabs } from './components/partnersTabs/partnersTabs';
import type { PartnersFrameProps } from './types';

import { ADMIN_PATHS } from '@admin/lib/adminPaths';

/** The partner area's title, its paste button and its tabs, above each of its pages. */
export function PartnersFrame({ counts, children }: PartnersFrameProps) {
  return (
    <main className="mx-auto flex max-w-[1160px] flex-col gap-6 px-4 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
            Parceiros
          </h1>
          <p className="text-[15px] text-admin-muted">
            Os prospectos que o bot do Grok acha, as candidaturas do site e quem entrou pelo link de
            cada um.
          </p>
        </div>
        <Link
          href={ADMIN_PATHS.partnersImport}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border-b-[3px] border-site-amber bg-site-red px-5 text-sm font-bold uppercase tracking-widest text-white hover:bg-site-red-hover"
        >
          <Plus aria-hidden className="size-[18px]" />
          Colar rodada
        </Link>
      </div>
      <PartnersTabs counts={counts} />
      {children}
    </main>
  );
}
