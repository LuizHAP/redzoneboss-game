import type { StatusAuthorProps } from './types';

import { formatAdminDate } from '@admin/lib/formatAdminDate';

function authorOf({ statusBy, statusAdmin }: StatusAuthorProps): string {
  if (statusBy === 'bot') return ' · pelo bot';
  if (statusBy === 'admin') return ` · por ${statusAdmin ?? 'um admin'}`;
  return '';
}

export function StatusAuthor(props: StatusAuthorProps) {
  return (
    <>
      <span className="text-xs text-admin-muted">
        desde {formatAdminDate(props.statusAt)}
        {authorOf(props)}
      </span>
      {props.statusNote !== null && (
        <span className="max-w-[220px] text-xs text-admin-soft">{props.statusNote}</span>
      )}
    </>
  );
}
