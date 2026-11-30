import { GROUP_CODE_ALPHABET, GROUP_CODE_LENGTH } from '../constants/groups';

const GROUP_CODE = new RegExp(`^[${GROUP_CODE_ALPHABET}]{${GROUP_CODE_LENGTH}}$`);

export function isGroupCode(value: string): boolean {
  return GROUP_CODE.test(value);
}

export function normalizeGroupCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  return isGroupCode(code) ? code : null;
}
