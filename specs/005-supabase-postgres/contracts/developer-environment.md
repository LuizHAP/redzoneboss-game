# Contract: Developer Environment

This feature's interface is the developer's: the commands they run, the settings they provide and
how the backend reacts. The game's HTTP API keeps every route and response as it is today, except
for the removed `/api/database/*` routes, which have no caller.

## Commands

Run from the repository root.

| Command                  | Does                                                                                          | Replaces                                         |
| ------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `yarn db:start`          | `supabase start`: auth, database, Studio and mail, on the 544xx ports                         | nothing (new)                                    |
| `yarn db:stop`           | `supabase stop`                                                                               | nothing (new)                                    |
| `yarn db:reset`          | `supabase db reset` (applies `supabase/migrations`), then the local fixtures seeder           | `db:seed:fresh`                                  |
| `yarn db:seed`           | runs only the local fixtures seeder against `DATABASE_URL`                                    | `db:seed` (which also created teams and players) |
| `yarn db:generate`       | `drizzle-kit generate`, writing a new `supabase/migrations/<timestamp>_<name>.sql`            | `db:generate` (SQLite)                           |
| `yarn db:studio`         | opens Supabase Studio (`http://localhost:54423`)                                              | `drizzle-kit studio`                             |
| `yarn db:reference-data` | regenerates the reference data SQL into a **new** migration file (never edits an applied one) | nothing (new)                                    |

Removed: `db:migrate`, `db:migrate:status`, `db:migrate:rollback`, `db:check`, `db:check:json`,
`db:check:tables`, `db:push`, `db:pull`, `db:seed:verify`, `db:seed:clear`.

## Settings

The root `.env` is shared and git-ignored. It may point to the real project.
`.env.development.local` is git-ignored and wins in development; it holds the local values.

| Variable                    | Read by                       | Local value                                               |
| --------------------------- | ----------------------------- | --------------------------------------------------------- |
| `DATABASE_URL`              | backend, drizzle-kit, scripts | `postgresql://postgres:postgres@127.0.0.1:54422/postgres` |
| `SUPABASE_URL`              | backend                       | `http://127.0.0.1:54421`                                  |
| `SUPABASE_ANON_KEY`         | backend                       | the anon key printed by `supabase status`                 |
| `SUPABASE_SERVICE_ROLE_KEY` | backend                       | the local service role key from `supabase status`         |
| `VITE_SUPABASE_URL`         | frontend (Vite)               | `http://127.0.0.1:54421`                                  |
| `VITE_SUPABASE_ANON_KEY`    | frontend (Vite)               | same anon key                                             |

`DATABASE_PATH` is removed.

## Dev guard

When `NODE_ENV` is not `production` and not `test`, the backend and the database scripts check the
host of `SUPABASE_URL` and of `DATABASE_URL` before connecting.

- **Allowed hosts**: `localhost`, `127.0.0.1` and `::1`.
- **On any other host**: the process exits with a non-zero code, before serving any request or
  running any query, and prints:
  `Refusing to start: <VARIABLE> points to <host>, not to this machine. Set the local value in .env.development.local.`
- **On a missing variable**: it exits and names the variable.

## Data API exposure

With the public (anon) key, or a user's key, a request to the local data API (`/rest/v1/<table>`)
for any game table returns no rows and cannot insert, update or delete.
