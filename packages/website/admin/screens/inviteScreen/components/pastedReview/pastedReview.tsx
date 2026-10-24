import { REVIEW_KINDS } from '../../reviewKinds';

import { StateChip } from '@admin/components/stateChip/stateChip';
import type { PastedEmailKind, PastedReview as Review } from '@admin/lib/types';

const ORDER: PastedEmailKind[] = ['new', 'revoked', 'invited', 'invalid'];

export function PastedReview({ review }: { review: Review }) {
  if (review.emails.length === 0) return null;
  const countOf = (kind: PastedEmailKind) => review.emails.filter((e) => e.kind === kind).length;

  return (
    <>
      <div className="flex flex-wrap gap-2" aria-live="polite">
        {ORDER.filter((kind) => countOf(kind) > 0).map((kind) => (
          <StateChip key={kind} tone={REVIEW_KINDS[kind].tone}>
            {countOf(kind)} {countOf(kind) === 1 ? REVIEW_KINDS[kind].one : REVIEW_KINDS[kind].many}
          </StateChip>
        ))}
      </div>
      <ul className="overflow-hidden rounded-lg border border-admin-rule">
        {review.emails.map(({ email, kind }) => (
          <li
            key={email}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-rule px-3.5 py-3 text-sm first:border-t-0"
          >
            <span className="break-all font-medium">{email}</span>
            <StateChip tone={REVIEW_KINDS[kind].tone}>{REVIEW_KINDS[kind].label}</StateChip>
          </li>
        ))}
      </ul>
    </>
  );
}
