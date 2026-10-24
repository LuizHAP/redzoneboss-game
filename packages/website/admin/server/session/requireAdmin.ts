import 'server-only';

import { notFound } from 'next/navigation';

import type { VerifiedAdmin } from './types';
import { verifyAdmin } from './verifyAdmin';

// Anyone else gets the page an unknown address gets, so /admin does not show it exists.
export async function requireAdmin(): Promise<VerifiedAdmin> {
  const admin = await verifyAdmin();
  if (admin === null) {
    notFound();
  }
  return admin;
}
