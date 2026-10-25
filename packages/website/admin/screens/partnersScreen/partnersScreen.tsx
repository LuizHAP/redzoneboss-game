'use client';

import { useState } from 'react';

import { ProspectRow } from './components/prospectRow/prospectRow';
import { ProspectToolbar } from './components/prospectToolbar/prospectToolbar';
import { ProspectTotalsRow } from './components/prospectTotalsRow/prospectTotalsRow';
import type { PartnersScreenProps } from './types';

import { filterProspects, type ProspectFilter } from '@admin/lib/prospects/filterProspects';
import { prospectTotals } from '@admin/lib/prospects/prospectTotals';

const HEADINGS = ['Conta', 'Nota', 'Audiência', 'Link', 'Status'];

export function PartnersScreen({ rows }: PartnersScreenProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ProspectFilter>('all');
  const shown = filterProspects(rows, search, filter);

  return (
    <>
      <ProspectTotalsRow totals={prospectTotals(rows)} />
      <section
        aria-labelledby="pipeline"
        className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line px-[22px] py-[18px]">
          <h2
            id="pipeline"
            className="font-display text-[22px] font-semibold uppercase tracking-wide"
          >
            Pipeline
          </h2>
          <ProspectToolbar
            search={search}
            onSearch={setSearch}
            filter={filter}
            onFilter={setFilter}
          />
        </div>
        {rows.length === 0 ? (
          <p className="px-[22px] py-8 text-sm text-admin-muted">
            Nenhum prospecto ainda. Cole a rodada do Grok ou deixe o bot mandar sozinho.
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-admin-muted">
                  {HEADINGS.map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={`py-3 font-semibold ${index === 0 ? 'px-[22px]' : 'px-3'}`}
                    >
                      {heading}
                    </th>
                  ))}
                  <th scope="col" className="px-[22px] py-3 text-right font-semibold">
                    Mensagens
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <ProspectRow key={row.id} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-admin-line px-[22px] py-3.5 text-[13px] text-admin-muted">
          {shown.length} de {rows.length} prospectos
        </div>
      </section>
    </>
  );
}
