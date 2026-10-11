# Quickstart: validating the site's SEO

Run from `.worktrees/red-55`. Agents never start the user's `yarn dev`. The site-only checks use
`npx next dev -p 3100`, and the production checks use `next build` and `next start -p 3100` in
`packages/website`.

## 1. Gates (FR-017)

`yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, Prettier on the changed
files, `yarn build`, `yarn test`. Run them through `rtk proxy` and judge them by exit code.

## 2. Skills and audit (FR-001, FR-002)

- `diff -r ~/Documents/Projetos/synchr/website/.claude/skills/<skill> .claude/skills/<skill>` is
  empty for all 14 skills.
- `specs/055-site-seo/audit.md` exists, and every finding has a status.

## 3. Production build (SC-001…SC-003)

With `next start -p 3100`:

- `curl -s -o /dev/null -w '%{http_code}' localhost:3100/robots.txt` returns 200, and so does
  `/sitemap.xml`. Their content matches [contracts/crawl.md](contracts/crawl.md).
- With the local `game` flag off, `/jogar` and `/jogar/login` return **404**. They and
  `/nao-existe` show the Portuguese not-found page ("Página não encontrada", FR-020).
- `next build` lists `/` as ◐ (partial prerender), and `.next/server/app/index.html` holds the H1
  and every section without a game button (FR-021).
- `curl -s localhost:3100/ | grep -o '<script type="application/ld+json">' | wc -l` returns 2 (the
  tag itself, since the text also appears inside the page's script payload), and both scripts parse
  as JSON.
- The home page's head matches the contract (title, description, canonical, locale).
- Requests with `Accept-Language: en-US`, and with the cookie `site-lang=en-US`, still get
  Portuguese, and there is no PT/EN switch.

## 4. Brand (SC-006, SC-007)

- The tab icon is the new brand's, at 16 px. `/jogar`'s icon is the same.
- Zooming into `public/centralPreview.webp` shows no readable team, stadium, conference or player
  name and no team color.

## 5. After the deploy (the user deploys)

- Repeat step 3 against https://redzoneboss.com.
- Run Google's Rich Results Test on the home page (0 errors) and a link-preview check (image,
  title, description).
- Run the Lighthouse SEO audit on the home page (95 or more).
- Run Lighthouse on mobile for the home page and record the LCP next to the audit's 7.1 s.
- Open `https://redzoneboss.com/nao-existe`: status 404 and the Portuguese page.
- The user submits `https://redzoneboss.com/sitemap.xml` to Search Console and Bing Webmaster Tools.
