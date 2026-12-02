import type { Request, Response } from 'express';
import { AuthError, login } from './auth.service.js';

export async function loginController(
  req: Request,
  res: Response,
) {
  try {
    const result = await login(req.body);

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }

    console.error(error);

    return res.status(500).json({
      error: 'Erro interno do servidor.',
    });
  }
}

export async function getCurrentUserController(
  req: Request,
  res: Response,
) {
  return res.status(200).json({
    user: req.user,
  });
}