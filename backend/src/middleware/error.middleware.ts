import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';

// ─── AppError ────────────────────────────────────────────────────────
// Throw this anywhere in the app for a controlled, operational error.

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── Centralized error handler (must be registered last) ─────────────

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // 1. Our own AppError (known, operational)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // 2. Mongoose validation errors (schema-level)
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e: any) => ({
      field: e.path,
      message: e.message,
    }));
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
    return;
  }

  // 3. Mongoose cast error (e.g. invalid ObjectId)
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
    });
    return;
  }

  // 4. MongoDB duplicate-key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    res.status(409).json({
      success: false,
      message: `Duplicate value for "${field}"`,
      errors: [{ field, message: `${field} already exists` }],
    });
    return;
  }

  // 5. Malformed JSON body (express.json() parser)
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body',
    });
    return;
  }

  // 6. Unexpected / programmer errors
  console.error('❌ Unexpected error:', err);

  const isDev = process.env.NODE_ENV === 'development';
  res.status(500).json({
    success: false,
    message: isDev ? err.message || 'Internal server error' : 'Internal server error',
    ...(isDev && { stack: err.stack }),
  });
};
