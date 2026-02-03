import { Request, Response, NextFunction } from 'express';

/**
 * Wraps async route handlers so Express receives a void-returning function.
 * Forwards promise rejections to next() for error middleware.
 */
export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export function asyncHandler(
  fn: AsyncRequestHandler
): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}
