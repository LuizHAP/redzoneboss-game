import { NextResponse, type NextRequest } from 'next/server';

import { isGameOpen } from '@/lib/gameAvailability';

// No route answers this address, so Next renders the site's not-found page with a 404.
const CLOSED_GAME_PATH = '/404';

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (await isGameOpen()) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(CLOSED_GAME_PATH, request.url));
}

export const config = {
  matcher: ['/jogar', '/jogar/:path*'],
};
