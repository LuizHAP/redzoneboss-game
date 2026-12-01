import { NextResponse, type NextRequest } from 'next/server';

import { completeEmailConfirmation } from '@game/server/auth/completeEmailConfirmation';

import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const target = await completeEmailConfirmation(request.nextUrl.searchParams, (code) =>
    supabase.auth.exchangeCodeForSession(code)
  );
  return NextResponse.redirect(new URL(target, request.url));
}
