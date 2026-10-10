# Contract: Environment Variables

The game's variables move to the site app's names (research R5). They are read from the repository's
root env files, as the site does today (`next.config.ts` → `loadEnvConfig`).

| Before (game, Vite)        | After (site app, Next)                          | Read by                                         | Default / note                            |
| -------------------------- | ----------------------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| `VITE_API_URL`             | `NEXT_PUBLIC_API_URL`                           | `game/lib/env.ts`, `shared/constants/app.ts`    | `http://localhost:3001/api`               |
| `VITE_SUPABASE_URL`        | `NEXT_PUBLIC_SUPABASE_URL` (exists)             | game and site Supabase clients                  | must be local in development (site guard) |
| `VITE_SUPABASE_ANON_KEY`   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (exists) | game and site Supabase clients                  | same value as before                      |
| `VITE_E2E_AUTH`            | `NEXT_PUBLIC_E2E_AUTH`                          | `game/lib/auth.tsx` (end-to-end sign-in bypass) | set only by `playwright.config.ts`        |
| `import.meta.env.DEV` etc. | `process.env.NODE_ENV`                          | devtools gate, env helpers                      | –                                         |
| `API_URL` (shared, Node)   | unchanged                                       | `shared/constants/app.ts`                       | kept for Node callers                     |

- Every `NEXT_PUBLIC_*` read is written out literally (`process.env.NEXT_PUBLIC_API_URL`) so that
  Next inlines it in the browser bundle.
- `.env.example` drops the `VITE_*` lines and documents the `NEXT_PUBLIC_*` ones.
- The developer's `.env.development.local` needs `NEXT_PUBLIC_API_URL` only when the backend is not
  on `http://localhost:3001/api`.
- The production Vercel project (redzoneboss.com) needs `NEXT_PUBLIC_API_URL` and the Supabase pair.
  Setting them is the user's step, with RED-18.
