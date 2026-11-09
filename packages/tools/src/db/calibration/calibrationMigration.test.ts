import { simulationCalibration } from '@endzone/database/schema/schema';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import { CALIBRATION_GROUP_KEYS } from '@endzone/shared/types/calibration';
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { buildCalibrationSql } from './buildCalibrationSql';

import { initTestDatabase } from '@/tests/testDatabase';

describe('the simulation calibration the migrations deliver', () => {
  it('holds one row per group, and every number is the one the code plays with', async () => {
    const db = await initTestDatabase({ seed: false });

    const rows = await db.select().from(simulationCalibration);

    expect(rows.map((row) => row.groupKey).sort()).toEqual([...CALIBRATION_GROUP_KEYS].sort());
    for (const key of CALIBRATION_GROUP_KEYS) {
      const row = rows.find((candidate) => candidate.groupKey === key);
      expect(row?.values, key).toEqual(JSON.parse(JSON.stringify(DEFAULT_CALIBRATION[key])));
    }
  });

  it('is written from the default, the same way every time', () => {
    expect(buildCalibrationSql()).toBe(buildCalibrationSql());
    for (const key of CALIBRATION_GROUP_KEYS) expect(buildCalibrationSql()).toContain(`'${key}'`);
  });

  it('never overwrites a group the owner tuned', async () => {
    const db = await initTestDatabase({ seed: false });
    await db
      .update(simulationCalibration)
      .set({ values: { SHORT: 0.5, MEDIUM: 0.5, DEEP: 0.5 } })
      .where(eq(simulationCalibration.groupKey, 'PASS_COMPLETION_RATES'));

    await db.execute(sql.raw(buildCalibrationSql()));

    const [row] = await db
      .select()
      .from(simulationCalibration)
      .where(eq(simulationCalibration.groupKey, 'PASS_COMPLETION_RATES'));
    expect(row?.values).toEqual({ SHORT: 0.5, MEDIUM: 0.5, DEEP: 0.5 });
  });

  it('refuses a group that is not an object', async () => {
    const db = await initTestDatabase({ seed: false });
    await expect(
      db.execute(
        sql`update simulation_calibration set values = '5'::jsonb where group_key = 'FUMBLES'`
      )
    ).rejects.toThrow();
  });
});
