import { NextResponse, type NextRequest } from 'next/server';

import { completeOAuthSignIn } from '@game/server/auth/completeOAuthSignIn';

import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  const target = await completeOAuthSignIn(request.nextUrl.searchParams, (code) =>
    supabase.auth.exchangeCodeForSession(code)
  );
  return NextResponse.redirect(new URL(target, request.url));
}
