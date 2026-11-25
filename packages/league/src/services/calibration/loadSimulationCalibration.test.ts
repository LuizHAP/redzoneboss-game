import { simulationCalibration } from '@endzone/database/schema/simulationCalibration';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import { CALIBRATION_GROUP_KEYS } from '@endzone/shared/types/calibration';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadSimulationCalibration } from './loadSimulationCalibration';

let db: Database;
const report = vi.fn();

const store = (groupKey: string, values: unknown) =>
  db
    .update(simulationCalibration)
    .set({ values })
    .where(eq(simulationCalibration.groupKey, groupKey));

beforeEach(async () => {
  db = await createTestDatabase();
  report.mockClear();
});

describe('loadSimulationCalibration', () => {
  it('reads the numbers the migrations deliver, which are the numbers the code plays with', async () => {
    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toEqual([]);
    expect(report).not.toHaveBeenCalled();
    expect(JSON.parse(JSON.stringify(calibration))).toEqual(
      JSON.parse(JSON.stringify(DEFAULT_CALIBRATION))
    );
  });

  it('reads a changed value, and keeps the tables keyed by lead as numbers', async () => {
    await store('PASS_COMPLETION_RATES', { SHORT: 0.72, MEDIUM: 0.58, DEEP: 0.3 });

    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toEqual([]);
    expect(calibration.PASS_COMPLETION_RATES.DEEP).toBe(0.3);
    expect(calibration.PASS_COMPLETION_RATES.SHORT).toBe(0.72);
    expect(calibration.TWO_POINT.LATE[-16]).toBe(0.8);
    expect(calibration.FOURTH_DOWN.GO_FOR_IT_RATES[2]).toEqual([0.95, 0.62, 0.5, 0.28, 0.06]);
  });

  it('plays a group whose rate left 0 to 1 with its default, and only that group', async () => {
    await store('SCRAMBLE', { EARLY_DOWN_RATE: 1.5, PASSING_DOWN_RATE: 0.078, YARDS_SCALE: 3.85 });
    await store('PASS_COMPLETION_RATES', { SHORT: 0.72, MEDIUM: 0.58, DEEP: 0.3 });

    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toEqual(['SCRAMBLE']);
    expect(calibration.SCRAMBLE).toEqual(DEFAULT_CALIBRATION.SCRAMBLE);
    expect(calibration.PASS_COMPLETION_RATES.DEEP).toBe(0.3);
    expect(report).toHaveBeenCalledOnce();
    expect(report.mock.calls[0]![0]).toBe('SCRAMBLE');
  });

  it.each([
    [
      'a number that is no number',
      { RUN_RATE: 'high', RUN_LOST_SHARE: 0.43, LOST_ON_SACK: 0.061, LOST_AFTER_CATCH: 0.0054 },
    ],
    ['a key left out', { RUN_RATE: 0.0156 }],
  ])('plays a group with %s with its default', async (_what, values) => {
    await db.execute(
      sql`update simulation_calibration set values = ${JSON.stringify(values)}::jsonb where group_key = 'FUMBLES'`
    );

    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toContain('FUMBLES');
    expect(calibration.FUMBLES).toEqual(DEFAULT_CALIBRATION.FUMBLES);
  });

  it('plays a missing row with the default', async () => {
    await db.delete(simulationCalibration).where(eq(simulationCalibration.groupKey, 'KICKOFF'));

    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toEqual(['KICKOFF']);
    expect(calibration.KICKOFF).toEqual(DEFAULT_CALIBRATION.KICKOFF);
  });

  it('plays a group the migrations have not delivered yet with its default, and keeps the stored ones', async () => {
    await db.delete(simulationCalibration).where(eq(simulationCalibration.groupKey, 'EXTRA_POINT'));
    await store('PASS_COMPLETION_RATES', { SHORT: 0.72, MEDIUM: 0.58, DEEP: 0.3 });

    const { calibration, fellBack } = await loadSimulationCalibration(db, report);

    expect(fellBack).toEqual(['EXTRA_POINT']);
    expect(calibration.EXTRA_POINT).toEqual(DEFAULT_CALIBRATION.EXTRA_POINT);
    expect(calibration.PASS_COMPLETION_RATES.DEEP).toBe(0.3);
  });

  it('plays every group with the default when the read fails, and starts the game anyway', async () => {
    const broken = {
      select: () => {
        throw new Error('connection lost');
      },
    } as unknown as Database;

    const { calibration, fellBack } = await loadSimulationCalibration(broken, report);

    expect(calibration).toBe(DEFAULT_CALIBRATION);
    expect(fellBack).toEqual([...CALIBRATION_GROUP_KEYS]);
    expect(report).toHaveBeenCalledWith('all', expect.any(Error));
  });

  it('reads the table once, however many groups it holds', async () => {
    let reads = 0;
    const counted = new Proxy(db, {
      get(target, property) {
        if (property === 'select') reads++;
        const value = Reflect.get(target, property) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });

    await loadSimulationCalibration(counted, report);

    expect(reads).toBe(1);
  });
});
