import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import { CALIBRATION_GROUP_KEYS } from '@endzone/shared/types/calibration';

import { formatSqlValue } from '@/db/referenceData/formatSqlValue';

// One row per group, from the code's default, so the migration never holds a number typed by hand.
// A row already there is the owner's tuning and stays.
export function buildCalibrationSql(): string {
  const rows = CALIBRATION_GROUP_KEYS.map((key) => {
    const values = formatSqlValue(JSON.stringify(DEFAULT_CALIBRATION[key]));
    return `  (${formatSqlValue(key)}, ${values}::jsonb)`;
  });
  return [
    'INSERT INTO "simulation_calibration" ("group_key", "values") VALUES',
    `${rows.join(',\n')}`,
    'ON CONFLICT ("group_key") DO NOTHING;',
    '',
  ].join('\n');
}
