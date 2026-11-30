import { GroupRefusalNotice } from '@game/components/groups/groupRefusalNotice/groupRefusalNotice';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

export function GroupNotFoundScreen() {
  return (
    <div className="page" data-testid="group-not-found-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <h1 className="font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
          Grupos
        </h1>
        <div className="max-w-[480px]">
          <GroupRefusalNotice code="not_found" message={groupRefusalMessage('not_found')} />
        </div>
      </main>
    </div>
  );
}
