import { NextResponse, type NextRequest } from 'next/server';

import { isGameOpen } from '@/lib/gameAvailability';

// No route answers this address, so Next renders the site's not-found page; the status has to be
// set here, or Vercel serves that page with a 200.
const CLOSED_GAME_PATH = '/404';

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (await isGameOpen()) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(CLOSED_GAME_PATH, request.url), { status: 404 });
}

export const config = {
  matcher: ['/jogar', '/jogar/:path*'],
};
