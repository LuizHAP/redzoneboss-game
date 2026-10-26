import type { ProspectRow } from '@admin/lib/prospects/types';

export type StatusAuthorProps = Pick<
  ProspectRow,
  'statusAt' | 'statusBy' | 'statusAdmin' | 'statusNote'
>;
