import type { Request, Response } from 'express';
import {
  createStockMovement,
  InventoryError,
} from './inventory.service.js';

export async function postStockMovement(req: Request, res: Response) {
  try {
    const { ingredientId, quantityDelta, movementType, reason } = req.body;

    if (
      typeof ingredientId !== 'string' ||
      typeof quantityDelta !== 'number' ||
      typeof movementType !== 'string' ||
      typeof reason !== 'string'
    ) {
      return res.status(400).json({
        message: 'Dados da movimentação inválidos.',
      });
    }

    const result = await createStockMovement({
      ingredientId,
      quantityDelta,
      movementType: movementType as 'entry' | 'loss' | 'adjustment',
      reason,
    });

    return res.status(201).json({
      message: 'Movimentação registrada com sucesso.',
      data: result,
    });
  } catch (error) {
    if (error instanceof InventoryError) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    console.error('Erro ao registrar movimentação:', error);

    return res.status(500).json({
      message: 'Erro interno ao registrar movimentação.',
    });
  }
}
