import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export interface ErrorDetail {
  field?: string;
  message: string;
}

/**
 * Application error with consistent HTTP status, machine code, and optional details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ErrorDetail[]
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: ErrorDetail[]
): void {
  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    404,
    'NOT_FOUND',
    `Route ${req.method} ${req.originalUrl} was not found.`
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details: ErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed.', details);
    return;
  }

  console.error('[DeskFlow API Error]', err);
  sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
}
