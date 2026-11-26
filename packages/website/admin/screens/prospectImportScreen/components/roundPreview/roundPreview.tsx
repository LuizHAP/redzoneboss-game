import { StateChip } from '@admin/components/stateChip/stateChip';
import type { ChipTone } from '@admin/components/stateChip/types';
import { KIND_LABELS } from '@admin/lib/prospects/prospectLabels';
import type { RoundEntry, RoundReview } from '@admin/lib/prospects/types';

const KINDS: Record<
  RoundEntry['kind'],
  { tone: ChipTone; one: string; many: string; label: string }
> = {
  new: { tone: 'info', one: 'novo', many: 'novos', label: 'Novo' },
  existing: {
    tone: 'neutral',
    one: 'já na pipeline',
    many: 'já na pipeline',
    label: 'Já na pipeline',
  },
  invalid: { tone: 'bad', one: 'inválido', many: 'inválidos', label: 'Inválido' },
};

const ERRORS = {
  not_json: 'Isto não é JSON, tabela nem CSV de prospectos. Cole o bloco do fim da rodada.',
  not_a_round: 'O JSON não tem a lista "prospects" da rodada.',
  too_many: 'Mais de 100 contas numa rodada.',
} as const;

function detailOf(entry: RoundEntry): string {
  if (entry.kind === 'invalid') return entry.reason;
  if (entry.kind === 'existing') return 'Fica como está';
  const { kind, score, ref } = entry.prospect;
  return [KIND_LABELS[kind], `nota ${score}`, ref].filter(Boolean).join(' · ');
}

export function RoundPreview({ review }: { review: RoundReview }) {
  if (!review.ok) {
    return (
      <p role="alert" className="text-sm text-[#fca5a5]">
        {ERRORS[review.error]}
      </p>
    );
  }
  const countOf = (kind: RoundEntry['kind']) =>
    review.entries.filter((entry) => entry.kind === kind).length;

  return (
    <section aria-label="Prévia" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" aria-live="polite">
        {(['new', 'existing', 'invalid'] as const)
          .filter((kind) => countOf(kind) > 0)
          .map((kind) => (
            <StateChip key={kind} tone={KINDS[kind].tone}>
              {countOf(kind)} {countOf(kind) === 1 ? KINDS[kind].one : KINDS[kind].many}
            </StateChip>
          ))}
      </div>
      <ul className="overflow-hidden rounded-[10px] border border-admin-line">
        {review.entries.map((entry, index) => (
          <li
            key={`${entry.handle}-${index}`}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-rule px-3.5 py-3 text-sm first:border-t-0"
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="break-all font-semibold">{entry.handle}</span>
              <span className="text-xs text-admin-muted">{detailOf(entry)}</span>
            </div>
            <StateChip tone={KINDS[entry.kind].tone}>{KINDS[entry.kind].label}</StateChip>
          </li>
        ))}
      </ul>
    </section>
  );
}
