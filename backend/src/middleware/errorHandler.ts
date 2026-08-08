import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { AppError, ValidationError } from '../utils/errors';
import { sendError } from '../utils/apiResponse';
import { env } from '../config/env';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return sendError(res, 'Validation failed', 422, {
      errors: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, {
      errors: err.errors,
      details: err.details,
    });
  }

  console.error(err);

  const message =
    env.NODE_ENV === 'production' ? 'Internal server error' : err instanceof Error ? err.message : 'Internal server error';

  return sendError(res, message, 500);
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError('Route not found', 404));
}

export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new ValidationError(
          'Validation failed',
          result.error.errors.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
          }))
        )
      );
    }
    req.body = result.data;
    next();
  };
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
