import type { GroupListProps } from './types';
import { GroupListItem } from '../groupListItem/groupListItem';

export function GroupList({ groups }: GroupListProps) {
  return (
    <section
      aria-label="Seus grupos"
      className="overflow-hidden rounded-lg border bg-card text-card-foreground"
    >
      <ul>
        {groups.map((group) => (
          <GroupListItem key={group.id} group={group} />
        ))}
      </ul>
    </section>
  );
}
