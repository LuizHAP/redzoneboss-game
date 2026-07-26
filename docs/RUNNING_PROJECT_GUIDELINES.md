# Project Execution Guidelines

## Important: Never run the project manually

The Endzone Simulator project is configured to run continuously in a production or persistent development environment. Never run commands like `yarn dev`, `yarn dev:frontend`, `yarn dev:backend` or similar, as this may cause conflicts, service interruptions, or duplicate instances.

## Database Verification

To verify, query, or manipulate data in the SQLite database, use command-line tools directly, without needing to run the project:

### Using SQLite CLI

```bash
sqlite3 packages/backend/db/database.db
```

### SQL Command Examples

After connecting to the database:

```sql
.schema  -- View table structure
SELECT * FROM teams LIMIT 10;  -- Query data
.quit  -- Exit
```

### Using project scripts

If there are specific scripts for migrations or seeds, run them directly:

```bash
yarn db:migrate
yarn db:seed
```

Avoid running the backend just to access the database. Always use direct access via SQLite for inspections and modifications.
