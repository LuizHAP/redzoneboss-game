import type { CreatedGroup } from '@game/server/actions/groups/types';

export interface CreateGroupFormProps {
  username: string;
  onCreated: (group: CreatedGroup) => void;
  /** True once a group was made, so the form cannot make a second one by accident */
  done: boolean;
}
