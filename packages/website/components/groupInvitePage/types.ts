import type { InviteView } from '@game/server/data/groups/types';

export interface GroupInvitePageProps {
  view: Exclude<InviteView, { kind: 'closed' }>;
}
