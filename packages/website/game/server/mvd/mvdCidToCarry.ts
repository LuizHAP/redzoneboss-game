import { headers } from 'next/headers';

import { isMvdCid } from '@/lib/mvd/isMvdCid';
import { mvdKey } from '@/lib/mvd/mvdConfig';

export async function mvdCidToCarry(raw: string | string[] | undefined): Promise<string | null> {
  if (mvdKey() === null) return null;
  if ((await headers()).get('sec-gpc') === '1') return null;
  return isMvdCid(raw) ? raw : null;
}
