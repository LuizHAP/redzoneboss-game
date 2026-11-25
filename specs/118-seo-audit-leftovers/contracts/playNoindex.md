# Contract: indexing signals of `/play` responses

Applies to every address under `/play` (the entry, every screen, the account screens, the auth
callback), open or closed, signed in or not (FR-007).

## Header, on every response

```text
X-Robots-Tag: noindex, nofollow
```

Set by `headers()` in `next.config.ts`, from `packages/website/lib/playNoindexHeaders.ts`, for the
sources `/play` and `/play/:path*` (the same entries as the proxy's matcher).

| Response                                                                       | Status                    | `X-Robots-Tag` | `<meta name="robots">`                 |
| ------------------------------------------------------------------------------ | ------------------------- | -------------- | -------------------------------------- |
| `/play/login`, `/play/signup`, `/play/forgot-password`, `/play/reset-password` | 200                       | yes            | yes, in `<head>`                       |
| a game screen with a session, flag on                                          | 200                       | yes            | yes                                    |
| `/play`, or a game screen without a session                                    | redirect to `/play/login` | yes            | none (no body)                         |
| `/play/auth/callback`                                                          | redirect                  | yes            | none (no body)                         |
| any `/play` address, flag off, no session                                      | 503 (maintenance rewrite) | yes            | yes (the maintenance layout's own tag) |

## Head, on pages

`<meta name="robots" content="noindex, nofollow">` from `app/play/layout.tsx`'s `metadata.robots`
(`{ index: false, follow: false }`). No page under `app/play/` overrides it. Unchanged by this
feature.

## Not changed

- `/maintenance` keeps its own `noindex, nofollow` and 503.
- `/admin` keeps its own `noindex, nofollow`.
- No `/play` address appears in `sitemap.xml`.
