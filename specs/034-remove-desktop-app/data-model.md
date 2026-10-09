# Data Model: Remove the Desktop App

No data changes. No table, column, migration or stored value changes.

The only database-related edit is a comment in `packages/backend/src/db/schema/gameSettings.ts`
that described the settings as persisting "for the local application (e.g., Electron app)".
Drizzle does not carry comments into migrations, so `yarn db:generate` must keep printing
`No schema changes`.
