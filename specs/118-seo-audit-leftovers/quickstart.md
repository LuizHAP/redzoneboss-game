# Quickstart: validating the SEO audit's leftovers

Run from `.worktrees/red-118`. Agents never start the site's dev server: it is already running. Find
the address of this worktree's site with `lsof -iTCP -sTCP:LISTEN` and the process's folder
(`lsof -a -p <pid> -d cwd`); the commands below say `localhost:3000`, so use the port you found if it
differs. Flip the game flag on the local Supabase only.

## 1. Automated (FR-012)

```bash
yarn workspace @endzone/website vitest run app/robots.test.ts app/sitemap.test.ts "app/(site)/layout.test.tsx" "app/(site)/page.test.tsx" app/play/layout.test.ts lib/playNoindexHeaders.test.ts proxy.test.ts
yarn test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

Judge them by exit code. All pass with no assertion loosened.

## 2. `robots.txt` follows the flag (US1, FR-003 to FR-008, SC-002)

Flag off first (the state after every `yarn db:reset`):

```bash
psql "$DATABASE_URL" -c "update feature_flags set enabled = false where key = 'game'"
curl -s http://localhost:3000/robots.txt
```

Expected: `User-Agent: *`, `Allow: /`, `Disallow: /play`, `Disallow: /api/`, then the `Sitemap:` line.

Turn the game on, wait 15 seconds (the flag's cache), read again:

```bash
psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"
curl -s http://localhost:3000/robots.txt
```

Expected: no `Disallow: /play` line; `Disallow: /api/`, `Allow: /` and the `Sitemap:` line are there. No
restart and no rebuild between the two reads.

Turn it off again, wait 15 seconds, and read once more: `Disallow: /play` is back (FR-008).

In the Orca browser, open `http://localhost:3000/robots.txt` after each flip and read the same
lines.

Production build (once, to prove the file is not prerendered):

```bash
yarn workspace @endzone/website build
```

The route table lists `/robots.txt` as dynamic (the `ƒ` mark), not static (`○`). The build needs the
repository's usual env files; if it cannot run here, record that and rely on the flip above, which
only passes when the file is read per request.

## 3. Every `/play` response says noindex (US1, FR-007, SC-003)

Flag on:

```bash
curl -sI http://localhost:3000/play | grep -iE '^(HTTP|location|x-robots-tag)'
curl -sI http://localhost:3000/play/login | grep -iE '^(HTTP|x-robots-tag)'
curl -sI http://localhost:3000/play/signup | grep -iE '^(HTTP|x-robots-tag)'
curl -sI http://localhost:3000/play/forgot-password | grep -iE '^(HTTP|x-robots-tag)'
curl -sI http://localhost:3000/play/reset-password | grep -iE '^(HTTP|x-robots-tag)'
curl -sI http://localhost:3000/play/roster | grep -iE '^(HTTP|location|x-robots-tag)'
curl -s http://localhost:3000/play/login | grep -o '<meta name="robots"[^>]*>'
```

Expected: each response has `x-robots-tag: noindex, nofollow`; `/play` and `/play/roster` answer a
redirect to `/play/login` (no session) and still carry the header; the login page's HTML holds
`<meta name="robots" content="noindex, nofollow"/>` before `</head>`.

Repeat the same `curl -sI` for `/play/roster` with the flag off: it answers 503 (the maintenance
rewrite) and still carries `x-robots-tag: noindex, nofollow`. If the header is missing on the 503,
the config header does not survive the proxy's rewrite: move it to `proxy.ts` (research R3, risk).

In the Orca browser, open `view-source:http://localhost:3000/play/login` and confirm the robots meta
in the head, with the flag on and off.

Signed in, with the flag on, open `http://localhost:3000/play/dashboard` and confirm the game looks
and behaves as before (FR-011).

## 4. No keywords meta (US2, FR-001, FR-002, SC-001)

```bash
curl -s http://localhost:3000/ | grep -ic 'name="keywords"'
curl -s http://localhost:3000/partners | grep -ic 'name="keywords"'
curl -s http://localhost:3000/supporters | grep -ic 'name="keywords"'
curl -s http://localhost:3000/privacy | grep -ic 'name="keywords"'
curl -s http://localhost:3000/ranking | grep -ic 'name="keywords"'
```

Expected: `0` for each. Then, on the home page, the title, description, canonical, robots, verification
tag and JSON-LD are as on `main` (compare with `curl -s https://redzoneboss.com/`, apart from the
keywords line).

## 5. After the merge and the deploy: the owner's steps

### 5.1 www redirect (US3, FR-010, SC-005)

Before the change, record the state (the audit measured 307, then 308 then 307):

```bash
curl -sI https://www.redzoneboss.com/ | grep -iE '^(HTTP|location)'
curl -sIL http://www.redzoneboss.com/ | grep -iE '^(HTTP|location)'
```

The owner, in Vercel: the project, Settings, Domains, `www.redzoneboss.com`, Edit, "Redirect to
Another Domain" with `redzoneboss.com` and status **308 Permanent Redirect**, then Save.

After it (allow a minute):

```bash
curl -sI https://www.redzoneboss.com/ | grep -iE '^(HTTP|location)'
curl -sIL http://www.redzoneboss.com/ | grep -iE '^(HTTP|location)'
```

Expected: the first answers `308` with `location: https://redzoneboss.com/`. The second shows only
`308` (or `301`) hops ending at `https://redzoneboss.com/`, with no `307`.

### 5.2 Live site

```bash
curl -s https://redzoneboss.com/ | grep -ic 'name="keywords"'
curl -s https://redzoneboss.com/robots.txt
curl -sI https://redzoneboss.com/play/login | grep -iE '^(HTTP|x-robots-tag)'
```

Expected: `0`; `robots.txt` with `Disallow: /play` while the game is closed, without it once the owner
opens the game; the header on `/play/login` in both states. Check `curl -sI https://redzoneboss.com/robots.txt`
carries no `cache-control` with `public` or `s-maxage`, so a flip is not held by the CDN.

Run the Lighthouse SEO audit on the home page: the score does not drop (SC-006).

### 5.3 Search Console (SC-004)

Once the game is open to everyone, in Search Console's page indexing report, `/play` addresses show
as "Excluded by noindex" and none as "Indexed, though blocked by robots.txt". Check again four weeks
after the game opens: 0 `/play` addresses indexed.
