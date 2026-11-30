import { careerGamePoints } from '@endzone/database/schema/careerPoints';
import { sql } from 'drizzle-orm';

export function weekStartSql() {
  return sql<string>`to_char(date_trunc('week', (${careerGamePoints.recordedAt})::timestamptz at time zone 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
}
