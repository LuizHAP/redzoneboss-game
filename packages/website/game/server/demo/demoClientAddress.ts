import 'server-only';

import { headers } from 'next/headers';

import { getClientIdentifier } from '@/lib/rateLimit';

export async function demoClientAddress(): Promise<string> {
  return getClientIdentifier(new Request('http://demo.invalid', { headers: await headers() }));
}
