# Research: The Website in This Repository

Checked on 2026-10-09: this repository at `fe1384b`, `endzone-manager/website` at `2ffe2a3`.

## R1. What comes over

- 54 tracked files, about 1,950 lines of TypeScript: Next.js App Router (`app/page.tsx`,
  `app/layout.tsx`, `app/api/signup/route.ts`, `app/api/rate-limit/clear/route.ts`), components,
  `lib/` (i18n, rate limit, validations, Supabase clients), `docs/`, `public/`.
- Left behind: `yarn.lock` (Yarn 1), `biome.json` (the site's real linter: its `lint` script ran
  Biome), and `eslint.config.mjs` (unused). The site's `.gitignore` (`.next/`, `next-env.d.ts`,
  `.vercel`, `.env*`) stays in its folder.

## R2. Versions

- **Decision**: pin every dependency to the version the old lockfile resolved, so nothing changes
  for visitors: `next` 16.1.1, `@supabase/ssr` 0.8.0, `@supabase/supabase-js` 2.90.1, `react` and
  `react-dom` 19.2.3, `zod` 4.3.5, `posthog-js` 1.320.0, and the rest (FR-002). `@next/env` 16.1.1
  becomes a direct dependency for R4. `vitest` joins the devDependencies at the repository's
  version for the guard's test.

## R3. Two React versions

- **Findings**: with default hoisting, the site-only `posthog-js` landed in the root
  `node_modules` and took React 18's types, so `next build` failed on `PostHogProvider`
  (`Type 'bigint' is not assignable to type 'ReactNode'`).
- **Decision**: `installConfig.hoistingLimits: "workspaces"` in the site's `package.json`. Every
  dependency of the site stays in `packages/website/node_modules` (React 19 and its types there,
  React 18 at the root for the game). Type check and build then pass. Cost: about 500 MB in the
  site's folder.

## R4. Settings and the real project

- **Findings**: Next reads `.env*` from its own folder only, while this repository keeps one
  `.env` (which may point to the real project) and `.env.development.local` (local) at the root.
  The signup route writes with `SUPABASE_SERVICE_ROLE_KEY` (or the publishable key) to
  `NEXT_PUBLIC_SUPABASE_URL`. The site reads `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`,
  `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`, `NEXT_PUBLIC_GA_TRACKINGID`,
  `NEXT_PUBLIC_GTM_ID`, and Vercel's own variables.
- **Decision**: `next.config.ts` loads the root files with `@next/env`'s `loadEnvConfig`, which
  gives `.env.development.local` priority in development, and, when Next runs the development
  server, calls `assertLocalSupabase` (`lib/assertLocalSupabase.ts`, tested), which refuses a
  missing or non-local `NEXT_PUBLIC_SUPABASE_URL`, like the backend's `assertLocalServices`
  (constitution V). On Vercel there are no files and the project's variables apply.
- The root `.env.example` documents `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the same local values as `VITE_SUPABASE_*`); the site's
  own `.env.example` goes.
- **Also**: Next picked the main checkout's `yarn.lock` as the workspace root from inside a
  worktree; `turbopack.root` and `outputFileTracingRoot` are set to the repository root.

## R5. Lint and format

- **Findings**: the repository's ESLint finds 55 problems in 20 of the site's files
  (`strict-boolean-expressions`, `no-explicit-any`, unused variables, `import/order`,
  `import/no-duplicates`, one `no-misused-promises`), plus Next's build output. The legacy-debt
  lists never take new or renamed files (`eslint-legacy-debt.json`), so every problem is fixed.
- **Decision**: ignore `**/.next/**` and `**/next-env.d.ts` globally; extend the React hooks and
  accessibility block to `packages/website/**/*.{ts,tsx}`; fix every finding without changing
  behavior; format the site with the repository's Prettier.

## R6. Style guide

- **Decision**: camelCase folders and files, no `index`, one folder per UI primitive like the game
  (`components/ui/button/button.tsx`), `components/<name>/<name>.tsx` for the rest,
  `lib/i18nContext.tsx`, `lib/rateLimit.ts`. `SignupForm` (254 lines) splits under the 200-line
  limit. Props types stay in the component file, as the game's UI primitives do.
- **Exceptions**: the App Router owns `page.tsx`, `layout.tsx`, `route.ts`, `globals.css`,
  `favicon.ico` and route folders that are URL segments (`app/api/rate-limit/clear`).
  `docs/STYLE_GUIDE.md` lists them next to the TanStack exception.

## R7. Commands, CI and Vercel

- Root: `dev` adds a `WEBSITE` process (`yarn dev:website`, Next on port 3000); `dev:website`,
  `build:website` and `test:website` join; `build`, `typecheck`, `lint` and `test` already loop
  over every workspace.
- CI: the test matrix adds `@endzone/website`; lint, format and build already cover it.
- `packages/website/vercel.json`: framework `nextjs`, `yarn install --immutable`, `yarn build`.
  Vercel needs the project switched by the user (README).
