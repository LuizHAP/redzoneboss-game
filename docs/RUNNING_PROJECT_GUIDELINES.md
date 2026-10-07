# Project Execution Guidelines

## Important: Never run the project manually

The Endzone Simulator project is configured to run continuously in a production or persistent development environment. Never run commands like `yarn dev`, `yarn dev:frontend`, `yarn dev:backend` or similar, as this may cause conflicts, service interruptions, or duplicate instances.

## Database Verification

To verify, query, or change data in the local database, use Supabase Studio or `psql` directly, without needing to run the project:

```bash
yarn db:studio   # Supabase Studio at http://localhost:54423
psql postgresql://postgres:postgres@127.0.0.1:54422/postgres
```

### SQL Command Examples

After connecting with `psql`:

```sql
\d teams                       -- View table structure
SELECT * FROM teams LIMIT 10;  -- Query data
\q                             -- Exit
```

### Using project scripts

```bash
yarn db:reset   # Rebuild from supabase/migrations, then seed
yarn db:seed    # Seed only the local test data
```

Avoid running the backend just to access the database. Use Studio or `psql` for inspections and changes.
