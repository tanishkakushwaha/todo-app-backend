import { Request, Response, NextFunction } from 'express';
import { logError } from '../config/database';
import { AuthRequest } from './auth';

export const errorHandler = async (
  err: any,
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Log error to database
  await logError(
    err,
    err.message || 'Internal server error',
    req.userId,
    req.path,
    req.method
  );

  // Send error response
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

