# Quickstart: Validating Separate Deploys

## 1. The backend bundle (SC-001)

```bash
yarn build:backend
ls packages/backend/dist   # server.js and server.js.map only
```

## 2. The backend alone, as a host runs it (SC-001)

Production mode reads `.env`, which points to the real project, so set the local values in the
shell (they win over the file) and use a port the dev stack does not use:

```bash
cd packages/backend
NODE_ENV=production PORT=3011 CORS_ORIGIN=https://app.example.test \
DATABASE_URL=<local> SUPABASE_URL=<local> SUPABASE_ANON_KEY=<local> SUPABASE_SERVICE_ROLE_KEY=<local> \
node dist/server.js
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3011/api/health                 # 200
curl -s -o /dev/null -w '%{http_code}\n' -H 'Origin: https://app.example.test' \
  http://localhost:3011/api/standings/seasons                                              # 200
curl -s -o /dev/null -w '%{http_code}\n' -H 'Origin: https://other.example.test' \
  http://localhost:3011/api/standings/seasons                                              # refused
```

Stop the process afterwards.

## 3. The frontend build for a remote API (SC-002)

```bash
VITE_API_URL=https://api.example.test/api yarn build:frontend
cat packages/frontend/dist/assets/*.js | grep -c 'localhost:3001'      # 0
cat packages/frontend/dist/assets/*.js | grep -c 'api.example.test'    # > 0
rm -rf packages/frontend/dist
```

## 4. Gates (SC-004)

```bash
yarn test && yarn typecheck && yarn lint && yarn lint:arch && yarn prettier --check .
(cd packages/frontend && npx tsc --noEmit -p .)
```

Judge each by its exit code.

## 5. Vercel (SC-003, SC-005, user)

Create the Vercel project from the repository with Root Directory `packages/frontend`, set
`ENABLE_EXPERIMENTAL_COREPACK=1`, `VITE_API_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`,
open the preview URL and reload a screen other than the home page.
