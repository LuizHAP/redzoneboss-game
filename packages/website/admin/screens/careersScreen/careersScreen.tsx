import Link from 'next/link';

import type { CareersScreenProps } from './types';

import { StateChip } from '@admin/components/stateChip/stateChip';
import { adminCareerPath } from '@admin/lib/adminPaths';
import { positionLabel } from '@admin/lib/careerLabels';

export function CareersScreen({ careers }: CareersScreenProps) {
  return (
    <main className="mx-auto flex max-w-[960px] flex-col gap-7 px-4 py-8 md:px-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
          Carreiras
        </h1>
        <p className="text-[15px] text-admin-muted">
          Avance uma carreira semana a semana pelo caminho real do jogo, para testar a temporada com
          dados de verdade.
        </p>
      </div>

      <section
        aria-label="Carreiras ativas"
        className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
      >
        {careers.length === 0 ? (
          <p className="p-[22px] text-sm text-admin-muted">Nenhuma carreira ativa.</p>
        ) : (
          <ul className="divide-y divide-admin-line">
            {careers.map((career) => (
              <li key={career.careerId}>
                <Link
                  href={adminCareerPath(career.careerId)}
                  className="flex flex-wrap items-center gap-x-6 gap-y-2 p-[22px] hover:bg-admin-active"
                >
                  <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-[20px] font-semibold uppercase tracking-wide">
                        {career.teamName}
                      </span>
                      {career.ownerIsAdmin && <StateChip tone="info">Admin</StateChip>}
                      {career.held && <StateChip tone="pending">Avançando</StateChip>}
                    </div>
                    <span className="text-sm text-admin-soft">{career.ownerUsername}</span>
                  </div>
                  <span className="text-sm text-admin-muted">{positionLabel(career.position)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
