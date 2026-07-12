import { Router } from 'express';

import {
  getHealth,
  getReadiness,
  getLiveness,
} from '@/controllers/healthController/healthController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const healthRouter = Router();

/**
 * @route   GET /api/health
 * @desc    Get basic health status
 * @access  Public
 */
healthRouter.get('/', asyncHandler(getHealth));

/**
 * @route   GET /api/health/ready
 * @desc    Readiness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/ready', asyncHandler(getReadiness));

/**
 * @route   GET /api/health/live
 * @desc    Liveness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/live', asyncHandler(getLiveness));

export default healthRouter;
