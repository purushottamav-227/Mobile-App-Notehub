import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/http';
import { verifyAuthToken } from '../utils/jwt';
import type { Role } from '../utils/constants';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return sendError(res, 'Authentication required.', 401);
  }

  try {
    const token = authHeader.slice(7);
    req.auth = verifyAuthToken(token);
    next();
  } catch {
    return sendError(res, 'Invalid or expired token.', 401);
  }
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return sendError(res, 'Authentication required.', 401);
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return sendError(res, 'You do not have permission for this action.', 403);
    }
    next();
  };
}
