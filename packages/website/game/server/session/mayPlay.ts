import 'server-only';

import type { VerifiedPlayer } from './types';

import { isGameOpen } from '@/lib/gameAvailability';

/** The game opens for everyone with its flag on, and for the invited and admins while it is closed. */
export async function mayPlay(player: VerifiedPlayer): Promise<boolean> {
  return player.invited || player.admin || (await isGameOpen());
}
