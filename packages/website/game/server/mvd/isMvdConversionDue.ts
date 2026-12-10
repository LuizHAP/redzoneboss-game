import { headers } from 'next/headers';

import { isWithinNewAccountWindow } from './newAccountWindow';

import type { VerifiedPlayer } from '@game/server/session/types';

import { mvdKey } from '@/lib/mvd/mvdConfig';

export async function isMvdConversionDue(
  player: Pick<VerifiedPlayer, 'signupCountedAt'>
): Promise<boolean> {
  if (mvdKey() === null) return false;
  if ((await headers()).get('sec-gpc') === '1') return false;
  return isWithinNewAccountWindow(player.signupCountedAt);
}
