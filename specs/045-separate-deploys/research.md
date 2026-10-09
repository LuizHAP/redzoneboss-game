# Research: Separate Frontend and Backend Deploys

Checked on 2026-10-09 against `main` at `fe1384b`.

## R1. Why the built backend does not start

- **Findings**: `yarn build:backend` runs `tsc` and `scripts/copy-dist.js`. The output keeps
  extensionless relative imports (`./config/loadEnvironmentOnImport`), which Node's ESM loader
  rejects (`ERR_MODULE_NOT_FOUND`), and it imports `@endzone/shared/...`, whose package exports
  point to `.ts` source. From source, `tsx` starts it fine in production mode.
- **Decision**: bundle `src/server.ts` with esbuild into one `dist/server.js` (ESM, Node 24,
  source map). The shared workspace and the backend's own modules are bundled; every package in the
  backend's `dependencies` (except `@endzone/shared`) stays external, so the host installs them and
  native or CommonJS packages load as they do from source. esbuild applies the backend's
  `tsconfig.json` `paths` (`@/…`) and the shared package's `exports` map.
- **Type safety kept**: CI has no typecheck job; `yarn build` was the backend's type gate. The
  new build runs `tsc --noEmit -p tsconfig.build.json` before bundling.
- **Tooling**: `esbuild` becomes a backend devDependency at `0.27.7`, the version already in the
  lockfile through `tsx`. The bundling logic lives in `src/bundle/bundleServer.ts` so a test can run
  it; `src/bundle/writeServerBundle.ts` is the command `yarn build` calls through `tsx`.
  `scripts/copy-dist.js` and the `postbuild` script go, since nothing else uses them.
- **Alternatives considered**: running `tsx` in production, rejected by the user (slower boot,
  `tsx` as a runtime dependency); adding `.js` extensions everywhere and building `shared` to JS,
  rejected as a repository-wide rewrite.

## R2. The environment file from the bundle

- **Findings**: `config/loadEnvironment.ts` finds the repository root four folders above its own
  file, "the same depth from src/config and dist/config". In the bundle the code runs from
  `packages/backend/dist/server.js`, one level shallower, so it would look above the repository.
  `.env` is git-ignored, so a host only has the variables its platform sets; on a server that keeps
  a `.env` in the repository root, the production build must still read it.
- **Decision**: find the backend's own folder by walking up to the nearest `package.json`, then go
  two levels up. It works from `src/config` and from `dist`.
- **Note**: in production mode the backend reads `.env`, which on a developer machine points to the
  real project. Running the production build locally therefore needs the local values set in the
  shell, which win over the file (quickstart step 2, README).

## R3. Requests without an `Origin`

- **Findings**: `getCorsOrigin` in `server.ts` refuses a missing origin both when `CORS_ORIGIN` is
  set (it is not in the list) and in development (`isLocalhostOrigin(undefined)` is false). The
  error handler turns the refusal into a 500, so a health check, `curl` or a server-to-server call
  fails.
- **Decision**: a request with no `Origin` header passes; browsers always send one on cross-origin
  requests, so the check still protects the browser case. The function moves to
  `config/corsOrigin.ts` so a test can call it.
- **Not changed**: a refused browser origin still surfaces as a 500 through the error handler.

## R4. Vercel

- **Decision**: `packages/frontend/vercel.json` with the Vite framework, `yarn install --immutable`,
  `yarn build`, output `dist` and the SPA rewrite `/(.*)` → `/index.html` from Vercel's Vite docs.
  The project's Root Directory is `packages/frontend`; Yarn finds the workspace root from there.
- **Findings** (Vercel docs and KB, 2026):
  - Yarn 4 runs through Corepack only with `ENABLE_EXPERIMENTAL_COREPACK=1` in the project's
    environment (Preview and Production) and `packageManager` in the root `package.json`, which the
    repository has (`yarn@4.17.1`); without it Vercel falls back to Yarn 1.
  - `nodeLinker: node-modules` is already set (RED-34).
  - Static files are served before rewrites, so the assets are not rewritten.
  - The frontend's build variables are `VITE_API_URL`, `VITE_SUPABASE_URL` and
    `VITE_SUPABASE_ANON_KEY`.
- **Validation**: the rewrite can only be confirmed on Vercel; `vite preview` already falls back
  to `index.html` by itself. The first preview deploy is the user's step.

## R5. What each side reads

- **Backend**: `NODE_ENV`, `PORT`, `CORS_ORIGIN` (comma-separated), `DATABASE_URL`,
  `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DEBUG`. The health endpoint is
  `/api/health` (also `/api/health/ready` and `/api/health/live`).
- **Frontend (build time)**: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **Seen, not changed**: the root `dev:web` script calls a frontend `_dev` script that does not
  exist, and the launcher's web mode uses it.
