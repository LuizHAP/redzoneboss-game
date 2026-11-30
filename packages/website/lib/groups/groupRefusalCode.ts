import type { GroupRefusalCode } from '@endzone/shared/types/groups';

const CODES: Record<GroupRefusalCode, true> = {
  wrong_code: true,
  group_full: true,
  locked: true,
  group_limit: true,
  username_not_chosen: true,
  not_found: true,
  not_owner: true,
  is_owner: true,
};

export function readGroupRefusalCode(code: string | undefined): GroupRefusalCode | null {
  return code !== undefined && Object.hasOwn(CODES, code) ? (code as GroupRefusalCode) : null;
}
