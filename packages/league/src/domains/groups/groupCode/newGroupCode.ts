import { randomInt } from 'node:crypto';

import { GROUP_CODE_ALPHABET, GROUP_CODE_LENGTH } from '@endzone/shared/constants/groups';

export function newGroupCode(): string {
  let code = '';
  for (let index = 0; index < GROUP_CODE_LENGTH; index += 1) {
    code += GROUP_CODE_ALPHABET[randomInt(GROUP_CODE_ALPHABET.length)];
  }
  return code;
}
