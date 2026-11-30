import { Users } from 'lucide-react';

import { GroupActions } from '../groupActions/groupActions';

export function EmptyGroups() {
  return (
    <section
      aria-label="Sem grupos"
      className="rounded-lg border bg-card p-4 text-card-foreground sm:p-5"
    >
      <div className="flex flex-col items-center gap-3 py-3 text-center">
        <span
          aria-hidden="true"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground"
        >
          <Users className="h-[22px] w-[22px]" />
        </span>
        <p className="text-base font-semibold">Você ainda não está em nenhum grupo.</p>
        <GroupActions />
      </div>
    </section>
  );
}
