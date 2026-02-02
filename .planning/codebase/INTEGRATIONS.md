# External Integrations

**Analysis Date:** 2026-02-02

## APIs & External Services

**Authentication:**

- Supabase - Primary authentication provider
  - SDK: @supabase/supabase-js 2.45.0
  - Auth: JWT-based authentication with PKCE flow
  - Client: Separate client configurations for frontend and backend
  - Environment variables: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

## Data Storage

**Databases:**

- SQLite (better-sqlite3) - Primary local database
  - Connection: Direct file-based connection
  - ORM: Drizzle ORM with type-safe queries
  - Migrations: Version-controlled schema migrations
  - Storage: Local file system per application instance

**File Storage:**

- Local filesystem only - No external file storage service

**Caching:**

- Local SQLite caching - No external caching service

## Authentication & Identity

**Auth Provider:**

- Supabase - Production authentication service
  - Implementation: JWT tokens with PKCE flow for frontend
  - Backend: Service role key for privileged operations
  - Connection pooling for improved performance
  - Optional fallback to local authentication when Supabase is not configured

**Local Authentication:**

- Custom user management in SQLite database for development/fallback

## Monitoring & Observability

**Error Tracking:**

- Not detected - No external error tracking service configured

**Logs:**

- Console logging - Basic logging to console
- Morgan 1.10.0 - HTTP request logging for backend
- Helmet 7.1.0 - Security headers and basic monitoring

## CI/CD & Deployment

**Hosting:**

- Electron desktop application - Cross-platform local deployment
- No web hosting - Application runs locally on user machines

**CI Pipeline:**

- Not detected - No external CI/CD service configuration found

## Environment Configuration

**Required env vars:**

- PORT=3001 - Backend server port
- NODE_ENV=development - Environment mode
- SUPABASE_URL - Supabase project URL
- SUPABASE_ANON_KEY - Supabase anonymous key
- SUPABASE_SERVICE_ROLE_KEY - Supabase service role key
- VITE_API_URL=http://localhost:3001/api - Frontend API endpoint
- VITE_SUPABASE_URL - Frontend Supabase URL
- VITE_SUPABASE_ANON_KEY - Frontend Supabase anonymous key

**Secrets location:**

- Environment variables (.env files)
- Separate configurations for frontend (VITE\_ prefixed) and backend

## Webhooks & Callbacks

**Incoming:**

- Not detected - No incoming webhook endpoints configured

**Outgoing:**

- Not detected - No outgoing webhook implementations

---

_Integration audit: 2026-02-02_

```

```
