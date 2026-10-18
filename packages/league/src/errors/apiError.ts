export class ApiError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const NotFoundError = (message: string = 'Resource not found') => new ApiError(message, 404);

export const BadRequestError = (message: string = 'Bad request') => new ApiError(message, 400);

export const UnauthorizedError = (message: string = 'Unauthorized') => new ApiError(message, 401);

export const ForbiddenError = (message: string = 'Forbidden') => new ApiError(message, 403);

export const ConflictError = (message: string = 'Conflict') => new ApiError(message, 409);

export const InternalServerError = (message: string = 'Internal server error') =>
  new ApiError(message, 500);
