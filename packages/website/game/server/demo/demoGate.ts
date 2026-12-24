import 'server-only';

import { verifyAdmin } from '@admin/server/session/verifyAdmin';

import { isDemoOpen } from '@/lib/demoAvailability';

// An open flag asks for no session; only a closed one looks for an admin.
export async function demoGate(): Promise<boolean> {
  if (await isDemoOpen()) return true;
  return (await verifyAdmin()) !== null;
}
