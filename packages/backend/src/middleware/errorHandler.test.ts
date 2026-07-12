/**
 * Error Handler Middleware Tests
 *
 * Unit tests for error handling middleware and error utilities.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  ApiError,
  NotFoundError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  InternalServerError,
  errorHandler,
  notFoundHandler,
} from './errorHandler';

import { createMockContext } from '@/tests/helpers/helpers';

describe('Error Handler Middleware', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  describe('ApiError class', () => {
    it('should create an error with default values', () => {
      const error = new ApiError('Test error');

      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.stack).toBeDefined();
    });

    it('should create an error with custom status code', () => {
      const error = new ApiError('Not found', 404);

      expect(error.message).toBe('Not found');
      expect(error.statusCode).toBe(404);
      expect(error.isOperational).toBe(true);
    });

    it('should create an error with custom operational flag', () => {
      const error = new ApiError('System error', 500, false);

      expect(error.isOperational).toBe(false);
    });
  });

  describe('Error factory functions', () => {
    it('NotFoundError should create 404 error', () => {
      const error = NotFoundError('Resource not found');

      expect(error).toBeInstanceOf(ApiError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Resource not found');
    });

    it('NotFoundError should use default message', () => {
      const error = NotFoundError();

      expect(error.message).toBe('Resource not found');
    });

    it('BadRequestError should create 400 error', () => {
      const error = BadRequestError('Invalid input');

      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('Invalid input');
    });

    it('UnauthorizedError should create 401 error', () => {
      const error = UnauthorizedError('Not authenticated');

      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Not authenticated');
    });

    it('ForbiddenError should create 403 error', () => {
      const error = ForbiddenError('Access denied');

      expect(error.statusCode).toBe(403);
      expect(error.message).toBe('Access denied');
    });

    it('InternalServerError should create 500 error', () => {
      const error = InternalServerError('Something went wrong');

      expect(error.statusCode).toBe(500);
      expect(error.message).toBe('Something went wrong');
    });
  });

  describe('errorHandler middleware', () => {
    it('should handle ApiError correctly', () => {
      const { req, res } = createMockContext();
      const error = new ApiError('Test API error', 400);

      errorHandler(error, req, res, vi.fn());

      expect(res._status).toBe(400);
      const response = res._json as {
        success: boolean;
        error: { message: string; statusCode: number; stack?: string };
      };
      expect(response.success).toBe(false);
      expect(response.error.message).toBe('Test API error');
      expect(response.error.statusCode).toBe(400);
    });

    it('should handle generic Error with default 500 status', () => {
      const { req, res } = createMockContext();
      const error = new Error('Generic error');

      errorHandler(error, req, res, vi.fn());

      expect(res._status).toBe(500);
      const response = res._json as {
        success: boolean;
        error: { message: string; statusCode: number; stack?: string };
      };
      expect(response.success).toBe(false);
      expect(response.error.message).toBe('Generic error');
      expect(response.error.statusCode).toBe(500);
    });

    it('should include stack trace in development', () => {
      process.env.NODE_ENV = 'development';
      const { req, res } = createMockContext();
      const error = new ApiError('Dev error', 400);

      errorHandler(error, req, res, vi.fn());

      const response = res._json as {
        error: { stack?: string };
      };
      expect(response.error.stack).toBeDefined();
    });

    it('should not include stack trace in production', () => {
      process.env.NODE_ENV = 'production';
      const { req, res } = createMockContext();
      const error = new ApiError('Prod error', 400);

      errorHandler(error, req, res, vi.fn());

      const response = res._json as {
        error: { stack?: string };
      };
      expect(response.error.stack).toBeUndefined();
    });

    it('should log error to console', () => {
      const { req, res } = createMockContext();
      const error = new ApiError('Logged error', 500);

      errorHandler(error, req, res, vi.fn());

      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('notFoundHandler middleware', () => {
    it('should create 404 error for unknown routes', () => {
      const { req, res, next } = createMockContext({
        method: 'GET',
        path: '/unknown/path',
      });

      notFoundHandler(req, res, next);

      expect(next.error).toBeDefined();
      expect(next.error).toBeInstanceOf(ApiError);
      expect((next.error as ApiError).statusCode).toBe(404);
      expect(next.error?.message).toContain('GET');
      expect(next.error?.message).toContain('/unknown/path');
    });

    it('should include HTTP method in error message', () => {
      const { req, res, next } = createMockContext({
        method: 'POST',
        path: '/api/test',
      });

      notFoundHandler(req, res, next);

      expect(next.error?.message).toContain('POST');
      expect(next.error?.message).toContain('/api/test');
    });
  });
});
