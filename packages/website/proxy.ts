import { NextResponse, type NextRequest } from 'next/server';

import { gamePaths } from '@game/navigation/gamePaths';

import { isGameOpen } from '@/lib/gameAvailability';
import { hasSessionCookie } from '@/lib/hasSessionCookie';
import { opensWhileClosed } from '@/lib/opensWhileClosed';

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
  // A rewrite answers with the page's own 200 unless the status is set here.
  if (isAdminPath(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL('/404', request.url), { status: 404 });
  }
  return NextResponse.rewrite(new URL(gamePaths.maintenance, request.url), { status: 503 });
}

export const config = {
  matcher: ['/play', '/play/:path*', '/admin', '/admin/:path*'],
};
