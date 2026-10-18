import { loadHubSnapshot } from '@endzone/league/services/hub/hubSnapshotService';
import type { Request, Response } from 'express';

import { initDatabase, requireDatabase } from '@/db/connection';
import { NotFoundError } from '@/middleware/errorHandler';

/**
 * @route GET /api/hub/:teamId
 */
export async function getHub(req: Request, res: Response): Promise<void> {
  initDatabase();
  const data = await loadHubSnapshot(requireDatabase(), req.params.teamId ?? '');
  if (!data) throw NotFoundError('Team not found');

  res.json({ success: true, data });
}
