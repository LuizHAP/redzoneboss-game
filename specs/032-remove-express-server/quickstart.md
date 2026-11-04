# Quickstart: Remove the Express server

1. `yarn install && yarn typecheck && yarn lint && yarn test && yarn build` pass.
2. `rg -n "@endzone/backend|dev:backend|start:backend|build:backend|test:backend|3001|NEXT_PUBLIC_API_URL" --glob '!specs' --glob '!docs/archive' --glob '!yarn.lock'` finds nothing.
3. `yarn db:reset` and `yarn db:demo-league` finish on the local Supabase (owner's stack).
4. `yarn ci:local` posts success, including its "Migrations: rules" step.
5. With `yarn dev` already running (not started here), the site plays a week: sign in, play,
   standings, roster. Nothing listens on 3001.
