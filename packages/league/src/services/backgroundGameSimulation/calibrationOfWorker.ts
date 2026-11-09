import { DEFAULT_CALIBRATION } from '@endzone/shared/constants/defaultCalibration';
import type { Calibration } from '@endzone/shared/types/calibration';

import type { BackgroundGameWorker } from './types';

export const calibrationOfWorker = (
  worker: Pick<BackgroundGameWorker, 'calibration'>
): Calibration => worker.calibration ?? DEFAULT_CALIBRATION;
