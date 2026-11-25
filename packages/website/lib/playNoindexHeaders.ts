// The two sources are the proxy's /play entries: `/play/:path*` does not match `/play` itself. The
// header sits next to the layout's robots tag because redirects, the 503 rewrite and route handlers
// have no head.
export function playNoindexHeaders() {
  return ['/play', '/play/:path*'].map((source) => ({
    source,
    headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
  }));
}
