import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { Calibration } from '@endzone/shared/types/calibration';
import { describe, expect, it } from 'vitest';

import { applyRosters } from './liveRosters';
import type { LiveRosters } from './types';
import type { BackgroundGameWorker } from '../types';

const rostersWith = (calibration: unknown): LiveRosters => ({
  playerNames: [],
  playerOVRs: [],
  calibration: calibration as Calibration,
});

const apply = (calibration: unknown) => {
  const worker = {} as BackgroundGameWorker;
  applyRosters(worker, rostersWith(calibration));
  return worker.calibration!;
};

describe('applyRosters', () => {
  it('fills a group a saved calibration lacks and leaves every stored group alone', () => {
    const { EXTRA_POINT: _missing, ...saved } = DEFAULT_CALIBRATION;
    const tuned = { ...saved, FUMBLES: { ...saved.FUMBLES, RUN_RATE: 0.5 } };

    const calibration = apply(tuned);

    expect(calibration.EXTRA_POINT).toEqual(DEFAULT_CALIBRATION.EXTRA_POINT);
    expect(calibration.FUMBLES.RUN_RATE).toBe(0.5);
    expect(calibration.PASS_SIDE).toEqual(DEFAULT_CALIBRATION.PASS_SIDE);
  });

  it('keeps the value of a group the saved calibration has', () => {
    const calibration = apply({ ...DEFAULT_CALIBRATION, EXTRA_POINT: { BLOCK_RATE: 0.5 } });

    expect(calibration.EXTRA_POINT.BLOCK_RATE).toBe(0.5);
  });

  it('leaves a worker with no saved calibration without one', () => {
    const worker = {} as BackgroundGameWorker;
    applyRosters(worker, { playerNames: [], playerOVRs: [] });

    expect(worker.calibration).toBeUndefined();
  });
});
