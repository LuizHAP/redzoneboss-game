import type { Request, Response } from 'express';

import { initDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';
import { loadHubSnapshot } from '@/services/hub/hubSnapshotService';

/**
 * @route GET /api/hub/:teamId
 */
export async function getHub(req: Request, res: Response): Promise<void> {
  initDatabase();
  const data = await loadHubSnapshot(req.params.teamId ?? '');
  if (!data) throw NotFoundError('Team not found');

  res.json({ success: true, data });
}
