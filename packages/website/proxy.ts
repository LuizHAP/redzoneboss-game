import { NextResponse, type NextRequest } from 'next/server';

import { isGameOpen } from '@/lib/gameAvailability';
import { opensWhileClosed } from '@/lib/opensWhileClosed';

// No route answers this address, so Next renders the site's not-found page; the status has to be
// set here, or Vercel serves that page with a 200.
const CLOSED_GAME_PATH = '/404';

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (opensWhileClosed(request) || (await isGameOpen())) {
    return NextResponse.next();
  }
  // A Server Action is a POST to the page's own address. Answered as an action the server does not
  // know, the page throws the same error it gets after a deploy and reloads into the not-found page.
  if (request.headers.has('next-action')) {
    return new NextResponse('Server action not found.', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'x-nextjs-action-not-found': '1' },
    });
  }
  return NextResponse.rewrite(new URL(CLOSED_GAME_PATH, request.url), { status: 404 });
}

export const config = {
  matcher: ['/play', '/play/:path*'],
};
