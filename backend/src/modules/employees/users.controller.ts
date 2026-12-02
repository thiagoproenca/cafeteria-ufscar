import type { Request, Response } from 'express';
import { createUser, UserError } from './users.service.js';

export async function createUserController(
  req: Request,
  res: Response,
) {
  try {
    const user = await createUser(req.body);

    return res.status(201).json(user);
  } catch (error) {
    if (error instanceof UserError) {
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