import type { Request, Response } from 'express';

import {
  createPayment,
  getOrderPayments,
} from './payments.service.js';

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

export async function postPaymentController(
  req: Request,
  res: Response,
) {
  try {
    const payment = await createPayment({
      orderId: req.params.orderId as string,
      paymentMethod: req.body.paymentMethod,
      amount: req.body.amount,
      amountReceived: req.body.amountReceived,
      userId: req.user!.userId,
      cardLast4: req.body.cardLast4,
    });

    return res.status(201).json(payment);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getOrderPaymentsController(
  req: Request,
  res: Response,
) {
  try {
    const payments = await getOrderPayments(
      req.params.orderId as string,
    );

    return res.status(200).json(payments);
  } catch (error) {
    return handleError(error, res);
  }
}