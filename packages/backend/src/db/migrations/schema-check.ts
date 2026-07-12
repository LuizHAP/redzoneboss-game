/**
 * Schema Drift Detection Utility
 *
 * This utility compares the expected schema (from Drizzle TypeScript definitions)
 * with the actual database schema to detect any drift or direct modifications.
 *
 * Usage:
 *   npm run db:check
 *   npx tsx src/db/migrations/schema-check.ts
 */

import { initDatabase, getSqlite, closeDatabase } from '@/db/connection';
import * as schema from '@/db/schema/schema';

interface TableInfo {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

// IndexInfo interface reserved for future index comparison features
// interface IndexInfo {
//   name: string;
//   unique: number;
//   origin: string;
//   partial: number;
// }

interface SchemaComparison {
  tableName: string;
  status: 'ok' | 'missing' | 'extra' | 'mismatch';
  details: string[];
}

interface SchemaDriftReport {
  timestamp: string;
  databasePath: string;
  hasDrift: boolean;
  tables: SchemaComparison[];
  summary: {
    totalTables: number;
    matchingTables: number;
    missingTables: number;
    extraTables: number;
    tablesWithDrift: number;
  };
  recommendations: string[];
}

/**
 * Get expected table names from Drizzle schema
 */
function getExpectedTables(): string[] {
  const tables: string[] = [];

  // Extract table names from schema exports
  for (const [, value] of Object.entries(schema)) {
    if (value && typeof value === 'object' && '_' in value) {
      // Drizzle table objects have internal metadata
      const tableConfig = (value as { _: { name: string } })._;
      if (tableConfig && tableConfig.name) {
        tables.push(tableConfig.name);
      }
    }
  }

  return tables.sort();
}

/**
 * Get actual table names from database
 */
function getActualTables(): string[] {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  const rows = sqlite
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type='table'
       AND name NOT LIKE 'sqlite_%'
       AND name != '_migrations'
       ORDER BY name`
    )
    .all() as { name: string }[];

  return rows.map((r) => r.name);
}

/**
 * Get column information for a table
 */
function getTableColumns(tableName: string): TableInfo[] {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  return sqlite.prepare(`PRAGMA table_info('${tableName}')`).all() as TableInfo[];
}

// getTableIndexes function reserved for future index comparison features
// function getTableIndexes(tableName: string): IndexInfo[] {
//   const sqlite = getSqlite();
//   if (!sqlite) {
//     throw new Error('Database not initialized');
//   }
//   return sqlite.prepare(`PRAGMA index_list('${tableName}')`).all() as IndexInfo[];
// }

/**
 * Get expected columns for a table from Drizzle schema
 */
interface ColumnDefinition {
  name?: string;
  type: string;
  nullable?: boolean;
  default?: unknown;
}

function getExpectedColumns(tableName: string): Map<string, ColumnDefinition> {
  const columns = new Map<string, ColumnDefinition>();

  for (const [, value] of Object.entries(schema)) {
    if (value && typeof value === 'object' && '_' in value) {
      const tableConfig = (value as { _: { name: string } })._;
      if (tableConfig && tableConfig.name === tableName) {
        // Extract column definitions
        for (const [colKey, colValue] of Object.entries(value)) {
          if (colKey !== '_' && colValue && typeof colValue === 'object') {
            columns.set(
              (colValue as { name?: string }).name || colKey,
              colValue as ColumnDefinition
            );
          }
        }
      }
    }
  }

  return columns;
}

/**
 * Compare table schema between expected and actual
 */
function compareTable(tableName: string): SchemaComparison {
  const actualColumns = getTableColumns(tableName);
  const expectedColumns = getExpectedColumns(tableName);
  const details: string[] = [];

  const actualColumnNames = new Set(actualColumns.map((c) => c.name));
  const expectedColumnNames = new Set(expectedColumns.keys());

  // Check for missing columns (in expected but not in actual)
  for (const colName of expectedColumnNames) {
    if (!actualColumnNames.has(colName)) {
      details.push(`Missing column: ${colName}`);
    }
  }

  // Check for extra columns (in actual but not in expected)
  for (const colName of actualColumnNames) {
    if (!expectedColumnNames.has(colName)) {
      details.push(`Extra column (possible direct modification): ${colName}`);
    }
  }

  // Check column type mismatches for matching columns
  for (const actualCol of actualColumns) {
    if (expectedColumnNames.has(actualCol.name)) {
      // Column exists in both, could add type checking here
      // Note: Type checking would require more sophisticated comparison
      // as Drizzle types don't directly map to SQLite PRAGMA output
    }
  }

  const status =
    details.length === 0
      ? 'ok'
      : details.some((d) => d.startsWith('Missing'))
        ? 'mismatch'
        : 'extra';

  return { tableName, status, details };
}

/**
 * Generate full schema drift report
 */
function generateDriftReport(dbPath?: string): SchemaDriftReport {
  // Initialize database
  initDatabase(dbPath !== undefined ? { dbPath } : {});

  const expectedTables = getExpectedTables();
  const actualTables = getActualTables();

  const expectedSet = new Set(expectedTables);
  const actualSet = new Set(actualTables);

  const tables: SchemaComparison[] = [];
  const recommendations: string[] = [];

  // Check for missing tables (expected but not in DB)
  for (const tableName of expectedTables) {
    if (!actualSet.has(tableName)) {
      tables.push({
        tableName,
        status: 'missing',
        details: ['Table does not exist in database - migrations may not have been applied'],
      });
      recommendations.push(`Run migrations to create table: ${tableName}`);
    }
  }

  // Check for extra tables (in DB but not expected)
  for (const tableName of actualTables) {
    if (!expectedSet.has(tableName)) {
      tables.push({
        tableName,
        status: 'extra',
        details: ['Table exists in database but not in schema - possible direct modification'],
      });
      recommendations.push(
        `Add table ${tableName} to schema or remove from database if not needed`
      );
    }
  }

  // Compare matching tables
  for (const tableName of expectedTables) {
    if (actualSet.has(tableName)) {
      const comparison = compareTable(tableName);
      tables.push(comparison);

      if (comparison.status !== 'ok') {
        for (const detail of comparison.details) {
          if (detail.startsWith('Extra')) {
            recommendations.push(`Review ${tableName}: ${detail}`);
          } else if (detail.startsWith('Missing')) {
            recommendations.push(`Run migrations for ${tableName}: ${detail}`);
          }
        }
      }
    }
  }

  // Calculate summary
  const summary = {
    totalTables: new Set([...expectedTables, ...actualTables]).size,
    matchingTables: tables.filter((t) => t.status === 'ok').length,
    missingTables: tables.filter((t) => t.status === 'missing').length,
    extraTables: tables.filter((t) => t.status === 'extra').length,
    tablesWithDrift: tables.filter((t) => t.status === 'mismatch').length,
  };

  const hasDrift =
    summary.missingTables > 0 || summary.extraTables > 0 || summary.tablesWithDrift > 0;

  if (!hasDrift) {
    recommendations.push('Schema is in sync - no action required');
  }

  return {
    timestamp: new Date().toISOString(),
    databasePath: dbPath || process.env.DATABASE_PATH || './data/endzone.db',
    hasDrift,
    tables: tables.sort((a, b) => a.tableName.localeCompare(b.tableName)),
    summary,
    recommendations,
  };
}

/**
 * Print formatted drift report
 */
function printReport(report: SchemaDriftReport): void {
  console.log('\n' + '='.repeat(60));
  console.log('           SCHEMA DRIFT DETECTION REPORT');
  console.log('='.repeat(60));
  console.log(`\nTimestamp: ${report.timestamp}`);
  console.log(`Database:  ${report.databasePath}`);
  console.log(`Status:    ${report.hasDrift ? '⚠️  DRIFT DETECTED' : '✅ IN SYNC'}`);

  console.log('\n' + '-'.repeat(60));
  console.log('SUMMARY');
  console.log('-'.repeat(60));
  console.log(`Total Tables:        ${report.summary.totalTables}`);
  console.log(`Matching:            ${report.summary.matchingTables}`);
  console.log(`Missing:             ${report.summary.missingTables}`);
  console.log(`Extra:               ${report.summary.extraTables}`);
  console.log(`With Column Drift:   ${report.summary.tablesWithDrift}`);

  console.log('\n' + '-'.repeat(60));
  console.log('TABLE STATUS');
  console.log('-'.repeat(60));

  for (const table of report.tables) {
    const icon =
      table.status === 'ok'
        ? '✅'
        : table.status === 'missing'
          ? '❌'
          : table.status === 'extra'
            ? '⚠️'
            : '🔄';

    console.log(`\n${icon} ${table.tableName} [${table.status.toUpperCase()}]`);

    if (table.details.length > 0) {
      for (const detail of table.details) {
        console.log(`   - ${detail}`);
      }
    }
  }

  if (report.recommendations.length > 0) {
    console.log('\n' + '-'.repeat(60));
    console.log('RECOMMENDATIONS');
    console.log('-'.repeat(60));
    for (let i = 0; i < report.recommendations.length; i++) {
      console.log(`${i + 1}. ${report.recommendations[i]}`);
    }
  }

  console.log('\n' + '='.repeat(60) + '\n');
}

/**
 * Main CLI handler
 */
async function main(): Promise<void> {
  const command = process.argv[2] || 'check';
  const dbPath = process.argv[3];

  try {
    switch (command) {
      case 'check':
      case 'verify': {
        const report = generateDriftReport(dbPath);
        printReport(report);
        closeDatabase();
        process.exit(report.hasDrift ? 1 : 0);
        break;
      }

      case 'json': {
        const jsonReport = generateDriftReport(dbPath);
        console.log(JSON.stringify(jsonReport, null, 2));
        closeDatabase();
        process.exit(jsonReport.hasDrift ? 1 : 0);
        break;
      }

      case 'tables':
        initDatabase(dbPath !== undefined ? { dbPath } : {});
        console.log('\nExpected Tables (from schema):');
        getExpectedTables().forEach((t) => console.log(`  - ${t}`));
        console.log('\nActual Tables (in database):');
        getActualTables().forEach((t) => console.log(`  - ${t}`));
        closeDatabase();
        break;

      default:
        console.log('Schema Drift Detection Utility');
        console.log('');
        console.log('Usage: schema-check.ts [command] [dbPath]');
        console.log('');
        console.log('Commands:');
        console.log('  check    - Check for schema drift (default)');
        console.log('  verify   - Alias for check');
        console.log('  json     - Output report as JSON');
        console.log('  tables   - List expected vs actual tables');
        console.log('');
        console.log('Examples:');
        console.log('  npx tsx schema-check.ts');
        console.log('  npx tsx schema-check.ts check ./custom/path.db');
        console.log('  npx tsx schema-check.ts json > report.json');
        process.exit(0);
    }
  } catch (error) {
    console.error('Error:', error);
    closeDatabase();
    process.exit(1);
  }
}

// Export functions for programmatic use
export { generateDriftReport, getExpectedTables, getActualTables };
export type { SchemaDriftReport };

// Run CLI if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
