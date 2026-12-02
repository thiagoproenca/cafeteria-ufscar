import type { Request, Response } from 'express';

import {
  addItemToOrder,
  cancelOrderItemById,
  updateOrderItemQuantity,
} from './orders.service.js';

import { InventoryError } from '../inventory/inventory.service.js';

function handleError(error: unknown, res: Response) {
  if (error instanceof InventoryError) {
    return res.status(error.statusCode).json({
      error: error.message,
    });
  }

  console.error(error);

  return res.status(500).json({
    error: 'Erro interno do servidor.',
  });
}

export async function postOrderItemController(
  req: Request,
  res: Response,
) {
  try {
    const item = await addItemToOrder({
      orderId: req.params.orderId as string,
      productId: req.body.productId,
      quantity: req.body.quantity,
    });

    return res.status(201).json(item);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function cancelOrderItemController(
  req: Request,
  res: Response,
) {
  try {
    const item = await cancelOrderItemById({
      itemId: req.params.id as string,
      reason: req.body.reason,
      userId: req.user!.userId,
      role: req.user!.role,
    });

    return res.status(200).json(item);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function patchOrderItemQuantityController(
  req: Request,
  res: Response,
) {
  try {
    const item = await updateOrderItemQuantity({
      itemId: req.params.id as string,
      quantity: req.body.quantity,
    });

    return res.status(200).json(item);
  } catch (error) {
    return handleError(error, res);
  }
}
