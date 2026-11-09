import { simulationCalibration } from '@endzone/database/schema/simulationCalibration';
import type { Database } from '@endzone/database/types';
import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import {
  CALIBRATION_GROUP_KEYS,
  type Calibration,
  type CalibrationGroupKey,
  type LoadedCalibration,
} from '@endzone/shared/types/calibration';
import { conformCalibrationGroup } from '@endzone/shared/utils/conformCalibrationGroup';

type Report = (group: CalibrationGroupKey | 'all', problem: unknown) => void;

const reportToLog: Report = (group, problem) => {
  const reason = problem instanceof Error ? problem.message : String(problem);
  console.error(`Simulation calibration: ${group} plays with the default (${reason})`);
};

/**
 * The calibration a game starts with: the stored groups, each read against the default it replaces.
 * A group that is missing or wrong, or a read that fails, plays with the default and is reported, so
 * a bad edit never stops a game from starting.
 */
export async function loadSimulationCalibration(
  db: Database,
  report: Report = reportToLog
): Promise<LoadedCalibration> {
  let rows: { groupKey: string; values: unknown }[];
  try {
    rows = await db.select().from(simulationCalibration);
  } catch (error) {
    report('all', error);
    return { calibration: DEFAULT_CALIBRATION, fellBack: [...CALIBRATION_GROUP_KEYS] };
  }

  const stored = new Map(rows.map((row) => [row.groupKey, row.values]));
  const fellBack: CalibrationGroupKey[] = [];
  const groups: Record<string, unknown> = {};
  for (const key of CALIBRATION_GROUP_KEYS) {
    try {
      if (!stored.has(key)) throw new Error('no row');
      groups[key] = conformCalibrationGroup(DEFAULT_CALIBRATION[key], stored.get(key));
    } catch (error) {
      fellBack.push(key);
      groups[key] = DEFAULT_CALIBRATION[key];
      report(key, error);
    }
  }
  return { calibration: groups as unknown as Calibration, fellBack };
}
