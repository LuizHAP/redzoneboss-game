import { players } from '@endzone/database/schema/schema';
import { getTableColumns } from 'drizzle-orm';

import type { ImportedPlayer } from './types';

import { formatSqlValue } from '@/db/referenceData/formatSqlValue';

// The generated roster used these ids; real players carry their public id.
const GENERATED_IDS = `"id" LIKE 'player-%'`;

const COLUMNS = Object.entries(getTableColumns(players)).filter(
  ([key]) => key !== 'createdAt' && key !== 'updatedAt'
);

function upsert(rows: ImportedPlayer[]): string {
  const header = COLUMNS.map(([, column]) => `"${column.name}"`).join(', ');
  const values = rows
    .map(
      (row) =>
        `  (${COLUMNS.map(([key]) => formatSqlValue(row[key as keyof ImportedPlayer])).join(', ')})`
    )
    .join(',\n');
  const updates = COLUMNS.filter(([key]) => key !== 'id')
    .map(([, column]) => `"${column.name}" = EXCLUDED."${column.name}"`)
    .concat(`"updated_at" = now()::text`)
    .join(', ');
  return `INSERT INTO "players" (${header}) VALUES\n${values}\nON CONFLICT ("id") DO UPDATE SET ${updates};`;
}

function freeAgents(rows: ImportedPlayer[]): string {
  const ids = rows.map((row) => formatSqlValue(row.id)).join(', ');
  return [
    `UPDATE "players" SET "team_id" = NULL, "status" = 'free_agent', "is_starter" = FALSE,`,
    `"depth_chart_position" = NULL, "updated_at" = now()::text`,
    `WHERE NOT ${GENERATED_IDS} AND "id" NOT IN (${ids});`,
  ].join(' ');
}

export function buildRealRostersSql(rows: ImportedPlayer[]): string {
  const statements = [
    `DELETE FROM "player_stats" WHERE "player_id" IN (SELECT "id" FROM "players" WHERE ${GENERATED_IDS});`,
    `DELETE FROM "players" WHERE ${GENERATED_IDS};`,
    upsert(rows),
    freeAgents(rows),
  ];
  return `${statements.join('\n--> statement-breakpoint\n')}\n`;
}
