import { ApiError } from '@endzone/league/errors/apiError';
import { Request, Response, NextFunction } from 'express';

export {
  ApiError,
  NotFoundError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  InternalServerError,
} from '@endzone/league/errors/apiError';

// Error response interface
interface ErrorResponse {
  success: false;
  error: {
    message: string;
    statusCode: number;
    stack?: string;
  };
}

// Global error handler middleware
// NOTE: Express only treats a middleware as an error handler when it declares
// four parameters (err, req, res, next). The `_next` argument must stay in the
// signature even though it is unused — dropping it makes Express skip this
// handler on errors and fall back to its default HTML error page.
export const errorHandler = (
  err: Error | ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Default values
  let statusCode = 500;
  let message = 'Internal Server Error';

  // Handle ApiError instances
  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    message = err.message;
  }

  // Log error for debugging
  console.error(`[Error] ${statusCode} - ${message}`);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }

  // Build response
  const response: ErrorResponse = {
    success: false,
    error: {
      message,
      statusCode,
    },
  };

  // Include stack trace in development
  if (process.env.NODE_ENV !== 'production' && err.stack) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

// 404 handler for unknown routes
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new ApiError(`Route ${req.method} ${req.path} not found`, 404));
};

export default { errorHandler, notFoundHandler, ApiError };
