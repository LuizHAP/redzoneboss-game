import type { Logger } from 'drizzle-orm/logger';

// Records every statement the test database runs, so a test can count a change's round trips.
export class QueryCounter implements Logger {
  statements: string[] = [];

  logQuery(query: string): void {
    this.statements.push(query);
  }

  reset(): void {
    this.statements = [];
  }

  count(pattern?: RegExp): number {
    return pattern === undefined
      ? this.statements.length
      : this.statements.filter((statement) => pattern.test(statement)).length;
  }
}
