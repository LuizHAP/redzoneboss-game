import { GROUPS_PER_ACCOUNT_LIMIT } from '@endzone/shared/constants/groups';

import type { GroupsScreenProps } from './types';

import { EmptyGroups } from '@game/components/groups/emptyGroups/emptyGroups';
import { GroupActions } from '@game/components/groups/groupActions/groupActions';
import { GroupList } from '@game/components/groups/groupList/groupList';
import { GroupsViewTracker } from '@game/components/groups/groupsViewTracker/groupsViewTracker';

export function GroupsScreen({ groups }: GroupsScreenProps) {
  return (
    <div className="page" data-testid="groups-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <GroupsViewTracker />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
              Grupos
            </h1>
            <p className="mt-1.5 max-w-xl text-[15px] text-muted-foreground">
              Compare seus pontos com amigos. Cada um joga na sua carreira.{' '}
              <strong className="text-foreground">
                {groups.length} de {GROUPS_PER_ACCOUNT_LIMIT} grupos
              </strong>
            </p>
          </div>
          {groups.length > 0 && <GroupActions />}
        </div>
        {groups.length === 0 ? <EmptyGroups /> : <GroupList groups={groups} />}
      </main>
    </div>
  );
}
