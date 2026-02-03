import { Router } from 'express';

import { getHealth, getReadiness, getLiveness } from '@/controllers/healthController';

export const healthRouter = Router();

/**
 * @route   GET /api/health
 * @desc    Get basic health status
 * @access  Public
 */
healthRouter.get('/', getHealth);

/**
 * @route   GET /api/health/ready
 * @desc    Readiness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/ready', getReadiness);

/**
 * @route   GET /api/health/live
 * @desc    Liveness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/live', getLiveness);

export default healthRouter;
