import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  userId: string;
  employeeId: string;
  role: 'admin' | 'attendant' | 'kitchen';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Token de autenticação não informado.',
    });
  }

  const token = authorization.slice(7);
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error('JWT_SECRET não foi configurada.');

    return res.status(500).json({
      error: 'Erro interno do servidor.',
    });
  }

  try {
    const payload = jwt.verify(token, secret) as AuthPayload;

    req.user = payload;

    return next();
  } catch {
    return res.status(401).json({
      error: 'Token inválido ou expirado.',
    });
  }
}