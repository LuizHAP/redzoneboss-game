import { isSeasonCardId } from '@endzone/shared/utils/seasonCardId';
import { NextResponse, type NextRequest } from 'next/server';

import { gamePaths } from '@game/navigation/gamePaths';
import { seasonCardExists } from '@game/server/data/seasonCard/seasonCardExists';

import { isDemoOpen } from '@/lib/demoAvailability';
import { isGameOpen } from '@/lib/gameAvailability';
import { hasSessionCookie } from '@/lib/hasSessionCookie';
import { opensWhileClosed } from '@/lib/opensWhileClosed';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isDemoPath(pathname: string): boolean {
  return pathname === '/demo' || pathname.startsWith('/demo/');
}

// /admin and /demo never depend on the game's flag. Closed, they answer a true 404 here, since a
// page's own not-found streams after the status. With a session the page checks the admin list.
// A demo step answers a closed demo itself, with the message the screen shows.
async function passes(request: NextRequest): Promise<boolean> {
  if (isAdminPath(request.nextUrl.pathname)) {
    return hasSessionCookie(request);
  }
  if (isDemoPath(request.nextUrl.pathname)) {
    return request.headers.has('next-action') || hasSessionCookie(request) || (await isDemoOpen());
  }
  return opensWhileClosed(request) || (await isGameOpen());
}

// Streamed pages send their robots tag late, and some crawlers only read the header.
const CARD_HEADERS = { 'X-Robots-Tag': 'noindex, nofollow' };

// A card's page is public whatever the game's flag. Like /admin, an unknown or deleted card answers
// a true 404 here, since the page's own not-found would stream after a 200. A read that does not
// answer in time leaves it to the page.
async function cardPasses(pathname: string): Promise<boolean> {
  const cardId = pathname.slice('/card/'.length);
  return isSeasonCardId(cardId) && (await seasonCardExists(cardId)) !== false;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (request.nextUrl.pathname.startsWith('/card/')) {
    return (await cardPasses(request.nextUrl.pathname))
      ? NextResponse.next({ headers: CARD_HEADERS })
      : NextResponse.rewrite(new URL('/404', request.url), { status: 404 });
  }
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
  if (isAdminPath(request.nextUrl.pathname) || isDemoPath(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL('/404', request.url), { status: 404 });
  }
  return NextResponse.rewrite(new URL(gamePaths.maintenance, request.url), { status: 503 });
}

export const config = {
  matcher: ['/play', '/play/:path*', '/admin', '/admin/:path*', '/card/:cardId', '/demo'],
};
