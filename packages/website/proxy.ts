import { NextResponse, type NextRequest } from 'next/server';

import { isGameOpen } from '@/lib/gameAvailability';
import { hasSessionCookie } from '@/lib/hasSessionCookie';
import { opensWhileClosed } from '@/lib/opensWhileClosed';

// No route answers this address, so Next renders the site's not-found page; the status has to be
// set here, or Vercel serves that page with a 200.
const CLOSED_GAME_PATH = '/404';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

// /admin never depends on the game's flag. Without a session it answers a true 404 here, since a
// page's own not-found streams after the status; the page then checks the admin list.
async function passes(request: NextRequest): Promise<boolean> {
  if (isAdminPath(request.nextUrl.pathname)) {
    return hasSessionCookie(request);
  }
  return opensWhileClosed(request) || (await isGameOpen());
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (await passes(request)) {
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
  matcher: ['/play', '/play/:path*', '/admin', '/admin/:path*'],
};
