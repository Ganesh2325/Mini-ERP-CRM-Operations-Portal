import { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Operation successful',
  statusCode = 200
) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 500,
  extras?: { errors?: unknown; details?: unknown }
) {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(extras?.errors !== undefined ? { errors: extras.errors } : {}),
    ...(extras?.details !== undefined ? { details: extras.details } : {}),
  });
}
