import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../common/errors.js';

export function requireOwnerRole(req: Request, _res: Response, next: NextFunction) {
  // In GPMP authentication, req.user provides account/session info.
  // We can verify user permission or role.
  const user = (req as any).user;
  if (!user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }
  next();
}
