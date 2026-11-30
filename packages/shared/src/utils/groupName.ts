import { GROUP_NAME_MAX_LENGTH, GROUP_NAME_MIN_LENGTH } from '../constants/groups';

export function cleanGroupName(input: string): string | null {
  const name = input.trim();
  const length = [...name].length;
  return length >= GROUP_NAME_MIN_LENGTH && length <= GROUP_NAME_MAX_LENGTH ? name : null;
}
