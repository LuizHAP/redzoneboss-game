import { Router } from 'express';
import { HealthController } from '../controllers/healthController';

export const healthRouter = Router();

/**
 * @route   GET /api/health
 * @desc    Get basic health status
 * @access  Public
 */
healthRouter.get('/', HealthController.getHealth);

/**
 * @route   GET /api/health/ready
 * @desc    Readiness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/ready', HealthController.getReadiness);

/**
 * @route   GET /api/health/live
 * @desc    Liveness check for Kubernetes/container orchestration
 * @access  Public
 */
healthRouter.get('/live', HealthController.getLiveness);

export default healthRouter;
