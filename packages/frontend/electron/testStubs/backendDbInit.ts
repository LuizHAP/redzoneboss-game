/**
 * Test stub for `@endzone/backend/db/electron-db-init`.
 *
 * `electron/main.ts` reaches for that module with a dynamic import, and the backend
 * maps the specifier to `./dist/db/electron-db-init.js` — its *build output*. Vite
 * resolves dynamic imports at transform time, so without this stub `electron/main.test.ts`
 * only passes when `packages/backend` happens to have been built already. That made the
 * suite pass locally and fail in CI, where the test job runs before the build job.
 *
 * The tests here cover the external-link handlers, never the database bootstrap, and
 * main.ts already wraps that import in try/catch. A no-op keeps the module graph
 * resolvable without pulling the backend build into the frontend test run.
 *
 * Wired up via `resolve.alias` in vitest.config.ts — test-only, it does not affect
 * vite.config.ts or the production build.
 */
export function initElectronDatabase(): Promise<void> {
  return Promise.resolve();
}
