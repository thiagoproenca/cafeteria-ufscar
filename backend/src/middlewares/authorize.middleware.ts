import type { Request, Response, NextFunction } from 'express';
import type { AuthPayload } from './auth.middleware.js';

type UserRole = AuthPayload['role'];

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Autenticação necessária.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Você não possui permissão para realizar esta operação.',
      });
    }

    return next();
  };
}