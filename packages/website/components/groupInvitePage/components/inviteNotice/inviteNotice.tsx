import type { InviteNoticeProps } from './types';

import { GroupRefusalNotice } from '@game/components/groups/groupRefusalNotice/groupRefusalNotice';

export function InviteNotice(props: InviteNoticeProps) {
  return (
    <>
      <h1 className="font-display text-[22px] font-bold leading-tight sm:text-[26px]">
        Convite para um grupo
      </h1>
      <GroupRefusalNotice {...props} />
    </>
  );
}
