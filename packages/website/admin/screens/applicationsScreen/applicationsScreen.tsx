import { formatAdminDate } from '@admin/lib/formatAdminDate';
import type { ApplicationRow } from '@admin/lib/prospects/types';

export function ApplicationsScreen({ rows }: { rows: ApplicationRow[] }) {
  return (
    <section
      aria-label="Candidaturas"
      className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
    >
      {rows.length === 0 ? (
        <p className="px-[22px] py-8 text-sm text-admin-muted">
          Ninguém se candidatou em /partners ainda.
        </p>
      ) : (
        <ul className="divide-y divide-admin-rule">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-1.5 px-[22px] py-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{row.name}</span>
                <span className="text-xs text-admin-muted">{formatAdminDate(row.createdAt)}</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-admin-soft">
                <a href={`mailto:${row.email}`} className="text-site-amber hover:text-[#fde68a]">
                  {row.email}
                </a>
                <a
                  href={row.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-site-amber hover:text-[#fde68a]"
                >
                  {row.profileUrl}
                </a>
                <span>
                  {row.platform} · {row.audience}
                </span>
                {row.source !== 'website' && <span>veio por {row.source}</span>}
              </div>
              {row.message !== null && (
                <p className="whitespace-pre-line text-[13px] text-[#e8dede]">{row.message}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
